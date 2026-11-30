import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import {
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
  writeSync,
} from "node:fs";
import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { registerHooks } from "node:module";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { ContentPackManifest } from "../domain/content-pack-types.ts";

// NOT NATIVE EXECUTION. Expo's filesystem, fetch and UUID modules are replaced at
// the module boundary by the Node stand-ins below, which act on a real owned
// temporary directory and hash with Node's SHA-256. Their create, open and delete
// rules copy a reading of the installed expo-file-system 58.0.15 iOS and Android
// sources; nothing here shows how a device behaves. The downloader, the download
// engine and verifyPackFile are the real modules.

type Fault =
  | "file.create"
  | "file.open"
  | "handle.write"
  | "handle.no-space"
  | "handle.close"
  | "handle.close-lost"
  | "directory.exists-hidden"
  | "directory.delete";
interface Init {
  readonly signal: AbortSignal;
}

const sdk = {
  documentRoot: "",
  availableDiskSpace: 123456 as number | null,
  quotaUnavailable: false,
  pointerTextReads: 0,
  payloadDigests: 0,
  declaredPayloadSize: null as number | null,
  nextId: (): string => randomUUID(),
  fetch: async (_url: string, _init: Init): Promise<unknown> => {
    throw new Error("No response prepared.");
  },
  openHandles: new Set<number>(),
  openHandlesAtDigest: [] as number[],
  faults: new Map<Fault, number>(),
};

function failIfAsked(fault: Fault) {
  const remaining = sdk.faults.get(fault) ?? 0;
  if (remaining === 0) return;
  sdk.faults.set(fault, remaining - 1);
  if (fault === "handle.no-space") {
    throw Object.assign(new Error("No space left on device"), {
      code: "ENOSPC",
    });
  }
  throw new Error(`Injected ${fault} failure.`);
}

function pathOf(parts: readonly (string | { readonly uri: string })[]) {
  const [first, ...rest] = parts.map((part) =>
    typeof part === "string" ? part : part.uri,
  );
  return join(fileURLToPath(first), ...rest);
}

class Directory {
  readonly uri: string;
  constructor(...parts: (string | { readonly uri: string })[]) {
    this.uri = `${pathToFileURL(pathOf(parts)).href.replace(/\/$/, "")}/`;
  }
  get exists() {
    const hidden = sdk.faults.get("directory.exists-hidden") ?? 0;
    if (hidden > 0) {
      sdk.faults.set("directory.exists-hidden", hidden - 1);
      return false;
    }
    const path = fileURLToPath(this.uri);
    return existsSync(path) && statSync(path).isDirectory();
  }
  create(
    options: {
      intermediates?: boolean;
      idempotent?: boolean;
      overwrite?: boolean;
    } = {},
  ) {
    if (this.exists && options.idempotent) return;
    if (this.exists && !options.overwrite) throw new Error("Already exists.");
    // Without `recursive`, an existing path is refused by the operating system.
    mkdirSync(fileURLToPath(this.uri), {
      recursive: options.intermediates ?? false,
    });
  }
  delete() {
    failIfAsked("directory.delete");
    if (!existsSync(fileURLToPath(this.uri)))
      throw new Error("Path does not exist.");
    rmSync(fileURLToPath(this.uri), { recursive: true });
  }
}

class File {
  readonly uri: string;
  constructor(...parts: (string | { readonly uri: string })[]) {
    this.uri = pathToFileURL(pathOf(parts)).href;
  }
  get exists() {
    const path = fileURLToPath(this.uri);
    return existsSync(path) && statSync(path).isFile();
  }
  get size() {
    return this.exists ? statSync(fileURLToPath(this.uri)).size : 0;
  }
  create() {
    failIfAsked("file.create");
    writeFileSync(fileURLToPath(this.uri), "", { flag: "wx" });
  }
  open(mode: string) {
    failIfAsked("file.open");
    assert.equal(mode, "w");
    const descriptor = openSync(fileURLToPath(this.uri), "r+");
    sdk.openHandles.add(descriptor);
    let logicallyClosed = false;
    return {
      writeBytes: async (bytes: Uint8Array) => {
        assert.ok(sdk.openHandles.has(descriptor), "write after close");
        failIfAsked("handle.no-space");
        failIfAsked("handle.write");
        let written = 0;
        while (written < bytes.byteLength)
          written += writeSync(descriptor, bytes, written);
      },
      close: () => {
        if (logicallyClosed) return;
        if ((sdk.faults.get("handle.close-lost") ?? 0) > 0) {
          // iOS sets isClosed before the fallible OS close. Later closes are no-ops.
          logicallyClosed = true;
          failIfAsked("handle.close-lost");
        }
        failIfAsked("handle.close");
        logicallyClosed = true;
        if (sdk.openHandles.delete(descriptor)) closeSync(descriptor);
      },
    };
  }
  info() {
    const path = fileURLToPath(this.uri);
    return existsSync(path)
      ? {
          exists: true,
          size:
            this.uri.includes("/packs/") && sdk.declaredPayloadSize !== null
              ? sdk.declaredPayloadSize
              : statSync(path).size,
        }
      : { exists: false };
  }
  async text() {
    sdk.pointerTextReads += 1;
    return readFileSync(fileURLToPath(this.uri), "utf8");
  }
  async write(text: string) {
    writeFileSync(fileURLToPath(this.uri), text, "utf8");
  }
  async digest(algorithm: string) {
    assert.equal(algorithm, "SHA-256");
    sdk.payloadDigests += 1;
    sdk.openHandlesAtDigest.push(sdk.openHandles.size);
    return createHash("sha256")
      .update(readFileSync(fileURLToPath(this.uri)))
      .digest("hex");
  }
}

Reflect.set(globalThis, "packDownloaderTestSdk", {
  CryptoDigestAlgorithm: { SHA256: "SHA-256" },
  digestStringAsync: async (algorithm: string, text: string) => {
    assert.equal(algorithm, "SHA-256");
    return createHash("sha256").update(text, "utf8").digest("hex");
  },
  Directory,
  File,
  FileMode: { ReadWrite: "rw", ReadOnly: "r", WriteOnly: "w" },
  Paths: {
    get availableDiskSpace() {
      if (sdk.quotaUnavailable) throw new Error("Space estimate unavailable");
      return sdk.availableDiskSpace;
    },
    get document() {
      return new Directory(pathToFileURL(sdk.documentRoot).href);
    },
  },
  fetch: (url: string, init: Init) => sdk.fetch(url, init),
  uuid: { v4: () => sdk.nextId() },
});

const standIns = new Map(
  Object.entries({
    "expo-file-system": ["Directory", "File", "FileMode", "Paths"],
    "expo/fetch": ["fetch"],
    "expo-crypto": ["CryptoDigestAlgorithm", "digestStringAsync"],
    expo: ["uuid"],
  }).map(([specifier, names]) => [
    specifier,
    `data:text/javascript,${encodeURIComponent(
      `export const { ${names.join(", ")} } = globalThis.packDownloaderTestSdk;`,
    )}`,
  ]),
);
registerHooks({
  resolve(specifier, context, nextResolve) {
    const url = standIns.get(specifier);
    return url ? { url, shortCircuit: true } : nextResolve(specifier, context);
  },
});

const { createNativePackDownloader, createPackDownloader } =
  await import("./pack-downloader.ts");

// Published SHA-256 vector for the three ASCII bytes "abc" (FIPS 180-2 example).
const published: ContentPackManifest = {
  packId: "starter-pack",
  version: "1.0.0",
  title: "Starter pack",
  description: "Download fixture",
  sizeBytes: 3,
  sha256: "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  license: "MIT",
  cardCount: 1,
  minAppVersion: "0.18.0",
};
const origin = "https://packs.example.test";
const url = `${origin}/starter/payload.json`;
const staging = "noodlepip-packs/staging/starter-pack";
const rootPrefix = "noodlepip-native-downloader-";
/** Bytes that a download must never change, including another attempt. */
const existing = {
  "library.json": "personal library",
  "noodlepip-packs/packs/starter-pack/abc/payload": "active pack",
  [`${staging}/earlier-attempt/payload`]: "earlier attempt",
};

/** Removes only the directory created here, directly under the OS temp directory. */
async function withDocumentRoot(action: (root: string) => Promise<void>) {
  const root = await mkdtemp(join(tmpdir(), rootPrefix));
  sdk.documentRoot = root;
  sdk.nextId = () => randomUUID();
  sdk.openHandlesAtDigest = [];
  sdk.faults.clear();
  try {
    for (const [path, content] of Object.entries(existing)) {
      await mkdir(dirname(join(root, path)), { recursive: true });
      await writeFile(join(root, path), content, { flag: "wx" });
    }
    await action(root);
  } finally {
    for (const descriptor of sdk.openHandles) closeSync(descriptor);
    sdk.openHandles.clear();
    assert.equal(dirname(root), resolve(tmpdir()));
    assert.ok(basename(root).startsWith(rootPrefix));
    await rm(root, { recursive: true });
  }
}

async function filesUnder(root: string) {
  const entries = await readdir(root, { recursive: true, withFileTypes: true });
  return Object.fromEntries(
    await Promise.all(
      entries
        .filter((entry) => entry.isFile())
        .map(async (entry) => {
          const path = join(entry.parentPath, entry.name);
          return [
            relative(root, path).replaceAll("\\", "/"),
            await readFile(path, "utf8"),
          ] as const;
        }),
    ),
  );
}

function response(chunks: readonly string[]) {
  const pending = chunks.map((chunk) => new TextEncoder().encode(chunk));
  return {
    status: 200,
    body: new ReadableStream<Uint8Array>({
      pull(controller) {
        const next = pending.shift();
        if (next) controller.enqueue(next);
        else controller.close();
      },
    }),
  };
}

test(
  "a download is requested without credentials, redirects or storage, written to a new staging attempt, closed, then verified; discard removes only that attempt",
  { timeout: 10_000 },
  async () => {
    await withDocumentRoot(async (root) => {
      const requests: unknown[] = [];
      sdk.nextId = () => "attempt-one";
      sdk.fetch = async (requested, init) => {
        requests.push({ requested, ...init });
        return response(["a", "bc"]);
      };
      const percents: number[] = [];
      const download = createPackDownloader({
        approvedOrigins: [origin],
      });

      const outcome = await download({
        manifest: published,
        url,
        onProgress: (progress) => percents.push(progress.percent),
      });

      assert.ok(outcome.ok);
      assert.ok(typeof outcome.staged === "string");
      assert.equal(
        fileURLToPath(outcome.staged),
        join(root, staging, "attempt-one", "payload"),
      );
      assert.deepEqual(await filesUnder(root), {
        ...existing,
        [`${staging}/attempt-one/payload`]: "abc",
      });
      assert.deepEqual(percents, [33, 100]);
      assert.deepEqual(sdk.openHandlesAtDigest, [0]);
      assert.equal(sdk.openHandles.size, 0);
      const [{ signal, ...sent }] = requests as [Init];
      assert.deepEqual(sent, {
        requested: url,
        method: "GET",
        credentials: "omit",
        redirect: "error",
        headers: { "Cache-Control": "no-store" },
      });
      assert.equal(signal.aborted, false);

      await outcome.discard();

      assert.deepEqual(await filesUnder(root), existing);
      assert.equal(existsSync(join(root, staging, "attempt-one")), false);
    });
  },
);

test(
  "a failed write or a cancellation partway through closes the handle and removes only that attempt, without hashing",
  { timeout: 10_000 },
  async () => {
    await withDocumentRoot(async (root) => {
      sdk.fetch = async () => response(["a", "bc"]);
      const download = createNativePackDownloader({
        approvedOrigins: [origin],
      });
      const controller = new AbortController();
      const interruptions = [
        {
          reason: "staging-failed",
          afterFirstWrite: () => sdk.faults.set("handle.write", 1),
        },
        { reason: "cancelled", afterFirstWrite: () => controller.abort() },
      ];

      for (const { reason, afterFirstWrite } of interruptions) {
        const onDisk: string[] = [];
        sdk.nextId = () => reason;

        const outcome = await download({
          manifest: published,
          url,
          signal: controller.signal,
          onProgress: () => {
            const partial = join(root, staging, reason, "payload");
            onDisk.push(readFileSync(partial, "utf8"));
            afterFirstWrite();
          },
        });

        assert.deepEqual(outcome, {
          ok: false,
          reason,
          cleanup: { state: "removed" },
        });
        assert.deepEqual(onDisk, ["a"]);
        assert.equal(sdk.openHandles.size, 0);
        assert.deepEqual(await filesUnder(root), existing);
        assert.equal(existsSync(join(root, staging, reason)), false);
      }
      assert.deepEqual(sdk.openHandlesAtDigest, []);
    });
  },
);

test(
  "a failed close or delete is reported with a retry; removal is not blocked by the handle, and a retry never deletes the path a second time",
  { timeout: 10_000 },
  async () => {
    await withDocumentRoot(async (root) => {
      sdk.fetch = async () => response(["a"]); // ends early: size-mismatch
      const download = createNativePackDownloader({
        approvedOrigins: [origin],
      });
      const attempt = (id: string) => {
        sdk.nextId = () => id;
        return download({ manifest: published, url });
      };

      sdk.faults.set("directory.delete", 1);
      const kept = await attempt("delete-fails");

      assert.ok(!kept.ok && kept.cleanup.state === "failed");
      assert.equal(kept.reason, "size-mismatch");
      assert.match(String(kept.cleanup.error), /Injected directory\.delete/);
      assert.equal(sdk.openHandles.size, 0);
      assert.deepEqual(await filesUnder(root), {
        ...existing,
        [`${staging}/delete-fails/payload`]: "a",
      });
      await kept.cleanup.retry();
      assert.deepEqual(await filesUnder(root), existing);

      sdk.faults.set("handle.close", 2);
      const open = await attempt("close-fails");

      assert.ok(!open.ok && open.cleanup.state === "failed");
      assert.match(String(open.cleanup.error), /Injected handle\.close/);
      assert.equal(sdk.openHandles.size, 1);
      assert.deepEqual(await filesUnder(root), existing);

      // Whatever now occupies the removed path no longer belongs to the attempt.
      const reused = join(root, staging, "close-fails");
      await mkdir(reused);
      await writeFile(join(reused, "payload"), "someone else");
      await assert.rejects(open.cleanup.retry(), /Injected handle\.close/);
      await assert.rejects(open.cleanup.retry(), /Injected handle\.close/);

      // Failed close cannot be upgraded to a release claim by retrying.
      assert.equal(sdk.openHandles.size, 1);
      assert.deepEqual(await filesUnder(root), {
        ...existing,
        [`${staging}/close-fails/payload`]: "someone else",
      });
    });
  },
);

test(
  "an occupied attempt directory is never removed; a directory this attempt did create is removed when its file cannot be set up; both report unknown cleanup",
  { timeout: 10_000 },
  async () => {
    await withDocumentRoot(async (root) => {
      sdk.fetch = async () => response(["abc"]);
      const download = createNativePackDownloader({
        approvedOrigins: [origin],
      });
      const refused = async (id: string) => {
        sdk.nextId = () => id;
        assert.deepEqual(await download({ manifest: published, url }), {
          ok: false,
          reason: "staging-failed",
          cleanup: { state: "unknown" },
        });
      };

      await refused("earlier-attempt");
      assert.deepEqual(await filesUnder(root), existing);

      for (const fault of ["file.create", "file.open"] as const) {
        sdk.faults.set(fault, 1);
        await refused(fault);
        assert.equal(existsSync(join(root, staging, fault)), false);
        assert.deepEqual(await filesUnder(root), existing);
      }

      // Removal fails too: the leftover stays, and nothing claims otherwise.
      sdk.faults.set("file.open", 1);
      sdk.faults.set("directory.delete", 1);
      await refused("left-behind");
      assert.deepEqual(await filesUnder(root), {
        ...existing,
        [`${staging}/left-behind/payload`]: "",
      });
      assert.equal(sdk.openHandles.size, 0);
    });
  },
);

test(
  "an unapproved origin or an over-limit manifest is refused with no request and no staging; origins are fixed when the downloader is built",
  { timeout: 10_000 },
  async () => {
    await withDocumentRoot(async (root) => {
      let requests = 0;
      sdk.fetch = async () => {
        requests += 1;
        return { status: 404, body: null };
      };
      const none: string[] = [];
      const hosts = [origin];
      const denyAll = createNativePackDownloader({ approvedOrigins: none });
      const download = createNativePackDownloader({ approvedOrigins: hosts });
      none.push(origin);
      hosts[0] = "https://other.example.test";
      const limit = 64 * 1024 * 1024;
      const refusal = (reason: string) => ({
        ok: false,
        reason,
        cleanup: { state: "not-needed" },
      });

      assert.deepEqual(
        await denyAll({ manifest: published, url }),
        refusal("url-not-approved"),
      );
      assert.deepEqual(
        await download({
          manifest: published,
          url: "https://other.example.test/payload.json",
        }),
        refusal("url-not-approved"),
      );
      // The manifest parser owns the same limit, so it refuses first.
      assert.deepEqual(
        await download({
          manifest: { ...published, sizeBytes: limit + 1 },
          url,
        }),
        refusal("manifest-invalid"),
      );
      assert.equal(requests, 0);
      // Still approved after the host's array changed, and the limit itself is allowed.
      assert.deepEqual(
        await download({ manifest: { ...published, sizeBytes: limit }, url }),
        refusal("http-status"),
      );
      assert.equal(requests, 1);
      assert.deepEqual(await filesUnder(root), existing);
      assert.deepEqual(await readdir(join(root, staging)), ["earlier-attempt"]);
    });
  },
);

test(
  "simultaneous downloads of one pack each get their own attempt, and discarding one leaves the other",
  { timeout: 10_000 },
  async () => {
    await withDocumentRoot(async (root) => {
      sdk.fetch = async () => response(["a", "b", "c"]);
      const download = createNativePackDownloader({
        approvedOrigins: [origin],
      });

      const [first, second] = await Promise.all([
        download({ manifest: published, url }),
        download({ manifest: published, url }),
      ]);

      assert.ok(first.ok && second.ok);
      assert.notEqual(first.staged, second.staged);
      for (const { staged } of [first, second]) {
        assert.equal(
          dirname(dirname(fileURLToPath(staged))),
          join(root, staging),
        );
        assert.equal(await readFile(fileURLToPath(staged), "utf8"), "abc");
      }
      assert.equal(sdk.openHandles.size, 0);

      await first.discard();

      assert.equal(existsSync(fileURLToPath(first.staged)), false);
      assert.deepEqual(await filesUnder(root), {
        ...existing,
        [relative(root, fileURLToPath(second.staged)).replaceAll("\\", "/")]:
          "abc",
      });
    });
  },
);

test("a native close that fails after marking itself closed cannot become a successful cleanup retry", async () => {
  await withDocumentRoot(async () => {
    sdk.fetch = async () => response(["a"]);
    sdk.faults.set("handle.close-lost", 1);
    const outcome = await createNativePackDownloader({
      approvedOrigins: [origin],
    })({ manifest: published, url });
    assert.ok(!outcome.ok && outcome.cleanup.state === "failed");
    assert.equal(sdk.openHandles.size, 1);
    await assert.rejects(outcome.cleanup.retry(), /Injected handle.close-lost/);
    assert.equal(sdk.openHandles.size, 1);
  });
});

test("an unreadable directory is not reported removed just because exists returned false", async () => {
  await withDocumentRoot(async (root) => {
    sdk.nextId = () => "hidden-attempt";
    sdk.fetch = async () => response(["a"]);
    const outcome = await createNativePackDownloader({
      approvedOrigins: [origin],
    })({
      manifest: published,
      url,
      onProgress: () => {
        sdk.faults.set("directory.exists-hidden", 1);
        sdk.faults.set("directory.delete", 1);
      },
    });
    const payload = join(root, staging, "hidden-attempt", "payload");
    assert.equal(await readFile(payload, "utf8"), "a");
    assert.ok(!outcome.ok && outcome.cleanup.state === "failed");
    await outcome.cleanup.retry();
    assert.deepEqual(await filesUnder(root), existing);
  });
});

test("the native registry persists pointer metadata for verified placed bytes and unregister never removes payloads", async () => {
  await withDocumentRoot(async (root) => {
    const existing = await filesUnder(root);
    const payload = join(
      root,
      "noodlepip-packs",
      "packs",
      published.packId,
      published.sha256,
      "payload",
    );
    await mkdir(dirname(payload), { recursive: true });
    await writeFile(payload, "abc");
    const { createNativePackRegistry } = await import("./pack-registry.ts");
    const registry = createNativePackRegistry();
    assert.equal((await registry.getState()).health, "fresh");
    await registry.registerPack(published);
    assert.deepEqual(
      await createNativePackRegistry().getPack(published.packId),
      published,
    );
    assert.equal((await registry.getState()).health, "ready");
    await registry.unregisterPack(published.packId);
    assert.deepEqual(await registry.listPacks(), []);
    assert.equal(await readFile(payload, "utf8"), "abc");
    const after = await filesUnder(root);
    for (const [path, content] of Object.entries(existing))
      assert.equal(after[path], content);
  });
});

test("the native registry refuses an oversized pointer before reading its text", async () => {
  await withDocumentRoot(async (root) => {
    const state = join(root, "noodlepip-packs", "state");
    await mkdir(state, { recursive: true });
    const raw = "x".repeat(262145);
    const pointer = join(state, "pointer-a.json");
    await writeFile(pointer, raw);
    sdk.pointerTextReads = 0;
    const { createNativePackRegistry } = await import("./pack-registry.ts");
    const registry = createNativePackRegistry();
    assert.equal((await registry.getState()).health, "degraded");
    assert.equal(sdk.pointerTextReads, 0);
    assert.equal(await readFile(pointer, "utf8"), raw);
  });
});

test("the native registry refuses an over-cap placed payload before hashing", async () => {
  await withDocumentRoot(async (root) => {
    const payload = join(
      root,
      "noodlepip-packs",
      "packs",
      published.packId,
      published.sha256,
      "payload",
    );
    await mkdir(dirname(payload), { recursive: true });
    await writeFile(payload, "abc");
    sdk.declaredPayloadSize = 500_000_000_000;
    sdk.payloadDigests = 0;
    try {
      const { createNativePackRegistry } = await import("./pack-registry.ts");
      await assert.rejects(createNativePackRegistry().registerPack(published));
      assert.equal(sdk.payloadDigests, 0);
      assert.equal(await readFile(payload, "utf8"), "abc");
    } finally {
      sdk.declaredPayloadSize = null;
    }
  });
});

test("native registry callers share serialization so concurrent registration cannot lose a pack", async () => {
  await withDocumentRoot(async (root) => {
    const second = { ...published, packId: "second-pack" };
    for (const pack of [published, second]) {
      const payload = join(
        root,
        "noodlepip-packs",
        "packs",
        pack.packId,
        pack.sha256,
        "payload",
      );
      await mkdir(dirname(payload), { recursive: true });
      await writeFile(payload, "abc");
    }
    const { createNativePackRegistry } = await import("./pack-registry.ts");
    await Promise.all([
      createNativePackRegistry().registerPack(published),
      createNativePackRegistry().registerPack(second),
    ]);
    assert.deepEqual(
      (await createNativePackRegistry().listPacks()).map((p) => p.packId),
      ["second-pack", "starter-pack"],
    );
  });
});

test("the managed native factory refuses a pre-aborted start without changing stored packs", async () => {
  await withDocumentRoot(async (root) => {
    const existing = await filesUnder(root);
    let requests = 0;
    sdk.fetch = async () => {
      requests++;
      return response(["abc"]);
    };
    const { createManagedPackDownloader } =
      await import("./pack-downloader.ts");
    const manager = createManagedPackDownloader({ approvedOrigins: [origin] });
    const signal = AbortSignal.abort();
    assert.deepEqual(
      await manager.startDownload({ manifest: published, url, signal }),
      {
        ok: false,
        reason: "cancelled",
        cleanup: { state: "not-needed" },
      },
    );
    assert.equal(requests, 0);
    assert.deepEqual(await filesUnder(root), existing);
  });
});

test("cancelling a native managed transfer preserves the existing verified registry and pack bytes", async () => {
  await withDocumentRoot(async (root) => {
    const payload = join(
      root,
      "noodlepip-packs",
      "packs",
      published.packId,
      published.sha256,
      "payload",
    );
    await mkdir(dirname(payload), { recursive: true });
    await writeFile(payload, "abc");
    const { createNativePackRegistry } = await import("./pack-registry.ts");
    const registry = createNativePackRegistry();
    await registry.registerPack(published);
    const before = await filesUnder(root);
    sdk.fetch = async () => ({
      status: 200,
      body: new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(new TextEncoder().encode("a"));
        },
        pull() {
          return new Promise<void>(() => {});
        },
      }),
    });
    const { createManagedPackDownloader } =
      await import("./pack-downloader.ts");
    const manager = createManagedPackDownloader({ approvedOrigins: [origin] });
    let written!: () => void;
    const firstWrite = new Promise<void>((resolve) => {
      written = resolve;
    });
    const pending = manager.startDownload({
      manifest: { ...published, version: "2.0.0" },
      url,
      onProgress: written,
    });
    await firstWrite;
    assert.deepEqual(await manager.cancelDownload(published.packId), {
      state: "cancelled",
      cleanup: { state: "removed" },
    });
    const result = await pending;
    assert.ok(!result.ok && result.reason === "cancelled");
    assert.deepEqual(await registry.getPack(published.packId), published);
    assert.deepEqual(await filesUnder(root), before);
  });
});

test("native quota snapshots report available bytes with device scope and a timestamp", async () => {
  const { readStorageQuota } = await import("./storage-quota.ts");
  sdk.availableDiskSpace = 123456;
  const snapshot = await readStorageQuota();
  assert.equal(snapshot.availableBytes, 123456);
  assert.equal(snapshot.scope, "device");
  assert.ok(
    Number.isSafeInteger(snapshot.checkedAtMs) && snapshot.checkedAtMs > 0,
  );
});

test("native quota failure or invalid values remain unknown rather than free space", async () => {
  const { readStorageQuota } = await import("./storage-quota.ts");
  sdk.quotaUnavailable = true;
  try {
    assert.equal((await readStorageQuota()).availableBytes, null);
  } finally {
    sdk.quotaUnavailable = false;
  }
  for (const available of [null, -1, NaN, Infinity]) {
    sdk.availableDiskSpace = available;
    assert.equal((await readStorageQuota()).availableBytes, null);
  }
  sdk.availableDiskSpace = 0;
  assert.equal((await readStorageQuota()).availableBytes, 0);
});

test("an out-of-space write after a fitting estimate preserves the verified pack and can retry", async () => {
  await withDocumentRoot(async (root) => {
    const payload = join(
      root,
      "noodlepip-packs",
      "packs",
      published.packId,
      published.sha256,
      "payload",
    );
    await mkdir(dirname(payload), { recursive: true });
    await writeFile(payload, "abc");
    const { createNativePackRegistry } = await import("./pack-registry.ts");
    const registry = createNativePackRegistry();
    await registry.registerPack(published);
    const before = await filesUnder(root);
    sdk.availableDiskSpace = 1048576;
    const { readStorageQuota } = await import("./storage-quota.ts");
    const { estimatePackStorage } =
      await import("../domain/pack-storage-estimate.ts");
    const quota = await readStorageQuota();
    assert.equal(
      estimatePackStorage({
        manifest: published,
        expandedBytes: 0,
        safetyMarginBytes: 0,
        quota,
        nowMs: quota.checkedAtMs,
        maxAgeMs: 1000,
      }).status,
      "estimate-fits",
    );
    sdk.fetch = async () => response(["abc"]);
    sdk.faults.set("handle.no-space", 1);
    const { createManagedPackDownloader } =
      await import("./pack-downloader.ts");
    const manager = createManagedPackDownloader({ approvedOrigins: [origin] });
    const failed = await manager.startDownload({ manifest: published, url });
    assert.deepEqual(failed, {
      ok: false,
      reason: "staging-failed",
      cleanup: { state: "removed" },
    });
    assert.deepEqual(await registry.getPack(published.packId), published);
    assert.deepEqual(await filesUnder(root), before);
    const retried = await manager.startDownload({ manifest: published, url });
    assert.ok(retried.ok);
    await retried.discard();
    assert.deepEqual(await registry.getPack(published.packId), published);
    assert.deepEqual(await filesUnder(root), before);
  });
});
