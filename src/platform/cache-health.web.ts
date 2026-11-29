import type {
  CheckedFiles,
  OfflineActionResult,
  OfflineCopy,
  OfflineReport,
} from "../domain/library-health";

// Both come from scripts/build-offline.mjs: the prefix plus 20 hex digits of the
// build hash, and the worker script. Anything else on this origin is not ours.
const ownCache = /^noodlepip-static-[0-9a-f]{20}$/;
const scriptPath = "/sw.js";
const installTimeout = 45_000;
const settleDelay = 1_500;

const supported = () =>
  window.isSecureContext && "serviceWorker" in navigator && "caches" in window;
const isOwnScript = (worker: ServiceWorker) =>
  worker.scriptURL === new URL(scriptPath, location.origin).href;

async function rootRegistration() {
  const registration = await navigator.serviceWorker.getRegistration("/");
  return registration?.scope === `${location.origin}/`
    ? registration
    : undefined;
}
/** A registration is ours only when every worker it holds runs our script. */
function ownerOf(registration: ServiceWorkerRegistration | undefined) {
  if (!registration) return "none";
  const workers = [
    registration.active,
    registration.waiting,
    registration.installing,
  ].filter((worker) => worker !== null);
  if (workers.length === 0) return "none";
  return workers.every(isOwnScript) ? "own" : "foreign";
}
const ownCacheNames = async () =>
  (await caches.keys()).filter((name) => ownCache.test(name));

/** The same path normalization the worker uses for its lookups. */
function cachePath(address: string): string | null {
  const url = new URL(address, location.href);
  if (url.origin !== location.origin) return null;
  try {
    return url.pathname
      .split("/")
      .map((part) => encodeURIComponent(decodeURIComponent(part)))
      .join("/");
  } catch {
    return url.pathname;
  }
}
/** Reads stored entries only; nothing here requests a file. */
async function readCopy(
  name: string,
  files: readonly CheckedFiles[],
): Promise<OfflineCopy> {
  const cache = await caches.open(name);
  const items: OfflineCopy["items"] = [];
  for (const { label, urls } of files) {
    let found = 0;
    for (const address of urls) {
      const path = cachePath(address);
      if (path && (await cache.match(path, { ignoreSearch: true }))) found += 1;
    }
    items.push({ label, found, total: urls.length });
  }
  return { entries: (await cache.keys()).length, items };
}
const readCopies = async (files: readonly CheckedFiles[]) =>
  Promise.all((await ownCacheNames()).map((name) => readCopy(name, files)));

export async function inspectOfflineCopy(
  files: readonly CheckedFiles[],
): Promise<OfflineReport> {
  if (!supported()) return { kind: "unsupported" };
  try {
    const registration = await rootRegistration();
    const controller = navigator.serviceWorker.controller;
    return {
      kind: "web",
      controlled: controller !== null && isOwnScript(controller),
      owner: ownerOf(registration),
      workers: {
        active: registration?.active?.state ?? null,
        waiting: registration?.waiting?.state ?? null,
        installing: registration?.installing?.state ?? null,
      },
      copies: await readCopies(files),
    };
  } catch {
    return { kind: "unreadable" };
  }
}

const unsupported: OfflineActionResult = {
  outcome: "unsupported",
  message:
    "This browser cannot keep an offline copy here. Use HTTPS or localhost.",
};

/** Never touches localStorage, other caches or another app's worker. */
export async function clearOfflineCopy(): Promise<OfflineActionResult> {
  if (!supported()) return unsupported;
  let unregistered = false;
  let removed = 0;
  try {
    const registration = await rootRegistration();
    // Unregister first: an installed worker with no files would not reinstall,
    // because its script is unchanged.
    if (registration && ownerOf(registration) === "own") {
      unregistered = await registration.unregister();
      if (!unregistered) throw new Error("Unregistering was refused.");
    }
    for (const name of await ownCacheNames())
      if (await caches.delete(name)) removed += 1;
    if ((await ownCacheNames()).length > 0)
      throw new Error("A copy is still present.");
  } catch {
    return {
      outcome: "failed",
      message:
        unregistered || removed > 0
          ? "Removal did not finish; part of the offline copy may remain. Your library was not touched. Try again, or reload while connected to rebuild the copy."
          : "The offline copy could not be removed. Your library was not touched.",
    };
  }
  return {
    outcome: "cleared",
    message:
      "Offline copy removed. Your library was not touched. Reloading while connected sets up a fresh copy; without a connection the app may not reopen.",
  };
}

const failed: OfflineActionResult = {
  outcome: "failed",
  message:
    "The offline copy could not be set up or checked. Connect to the internet and try again. Your library was not touched.",
};
const pending: OfflineActionResult = {
  outcome: "pending",
  message:
    "Setup has not finished, so this is not confirmed. It may complete in the background; refresh the status later.",
};

/** Resolves when a worker activates, is left waiting, or is thrown away. */
function settled(
  worker: ServiceWorker,
): Promise<"active" | "waiting" | "failed"> {
  return new Promise((resolve) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const finish = (result: "active" | "waiting" | "failed") => {
      worker.removeEventListener("statechange", check);
      clearTimeout(timer);
      resolve(result);
    };
    function check() {
      if (worker.state === "activated") finish("active");
      else if (worker.state === "redundant") finish("failed");
      // "installed" may be a brief step towards activation or a real wait.
      else if (worker.state === "installed" && timer === undefined)
        timer = setTimeout(() => {
          if (worker.state === "installed") finish("waiting");
        }, settleDelay);
    }
    worker.addEventListener("statechange", check);
    check();
  });
}
async function install(
  files: readonly CheckedFiles[],
  attempt: { expired: boolean },
): Promise<OfflineActionResult> {
  const before = ownerOf(await rootRegistration());
  if (before === "foreign")
    return {
      outcome: "failed",
      message:
        "Another app's service worker manages this address. Noodlepip left it alone, so no offline copy was set up.",
    };
  const register = () =>
    navigator.serviceWorker.register(scriptPath, { updateViaCache: "none" });
  let registration = await register();
  let fresh = before === "none";
  if (!registration.installing) await registration.update();
  // An unchanged script is never reinstalled, so an emptied copy needs a new
  // registration. The check above has just reached the server.
  if (!registration.installing && !registration.waiting) {
    const copies = await readCopies(files);
    if (copies.every((copy) => copy.entries === 0)) {
      if (attempt.expired) return pending;
      if (registration.active && ownerOf(registration) === "own") {
        const repaired = await new Promise<boolean>((resolve) => {
          const channel = new MessageChannel();
          let finished = false;
          const finish = (ok: boolean) => {
            if (finished) return;
            finished = true;
            clearTimeout(timer);
            channel.port1.close();
            resolve(ok);
          };
          const timer = setTimeout(() => finish(false), 8_000);
          channel.port1.onmessage = (event: MessageEvent<unknown>) => {
            const result = event.data;
            finish(
              typeof result === "object" &&
                result !== null &&
                "repaired" in result &&
                result.repaired === true,
            );
          };
          try {
            registration.active!.postMessage(
              { type: "NOODLEPIP_REPAIR_OFFLINE" },
              [channel.port2],
            );
          } catch {
            channel.port2.close();
            finish(false);
          }
        });
        if (attempt.expired) return pending;
        if (repaired) {
          const verified = (await readCopies(files)).some((copy) =>
            copy.items.every((item) => item.found === item.total),
          );
          if (verified)
            return {
              outcome: "active",
              message:
                "Offline copy installed and active. The checked files are present.",
            };
        }
      }
      if (ownerOf(registration) !== "own" || !(await registration.unregister()))
        return failed;
      registration = await register();
      fresh = true;
    }
  }
  const worker = registration.installing ?? registration.waiting;
  const result = worker ? await settled(worker) : "active";
  if (result === "failed") return failed;
  if (result === "waiting")
    return {
      outcome: "waiting",
      message:
        "A new version is downloaded but not active. Close all Noodlepip tabs and reopen to use it.",
    };
  if (registration.active?.state !== "activated") return pending;
  const complete = (await readCopies(files)).some(
    (copy) =>
      copy.entries > 0 && copy.items.every((item) => item.found === item.total),
  );
  if (!complete)
    return {
      outcome: "incomplete",
      message:
        "The offline worker is active, but some checked files are missing. Remove the offline copy, then reload while connected to rebuild it.",
    };
  return worker || fresh
    ? {
        outcome: "active",
        message:
          "Offline copy installed and active. The checked files are present.",
      }
    : {
        outcome: "current",
        message:
          "No newer version was found. The checked files are already present, so nothing was downloaded again.",
      };
}
export async function retryOfflineCopy(
  files: readonly CheckedFiles[],
): Promise<OfflineActionResult> {
  if (!supported()) return unsupported;
  const attempt = { expired: false };
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      install(files, attempt),
      new Promise<OfflineActionResult>((resolve) => {
        timer = setTimeout(() => {
          attempt.expired = true;
          resolve(pending);
        }, installTimeout);
      }),
    ]);
  } catch {
    return failed;
  } finally {
    clearTimeout(timer);
  }
}
