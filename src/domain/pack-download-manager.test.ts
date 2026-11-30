import assert from "node:assert/strict";
import { openAsBlob } from "node:fs";
import { getEventListeners } from "node:events";
import {
  mkdir,
  mkdtemp,
  open,
  readdir,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import test from "node:test";
import { verifyPackBlob } from "../platform/pack-integrity.web.ts";
import { createPackDownloadManager } from "./pack-download-manager.ts";
import { stagePackDownload, type PackDownloadIO } from "./pack-download.ts";

const manifest = {
  packId: "starter-pack",
  version: "1.0.0",
  title: "Starter pack",
  description: "Cancellation fixture",
  sizeBytes: 3,
  sha256: "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  license: "MIT",
  cardCount: 1,
  minAppVersion: "0.18.0",
};
const request = { manifest, url: "https://packs.example.test/payload" };
function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}
type Step = "create" | "write" | "verify" | "discard";
async function withHost(
  action: (host: { io: PackDownloadIO<string>; root: string }) => Promise<void>,
  before: (step: Step) => void | Promise<void> = () => {},
) {
  const root = await mkdtemp(join(tmpdir(), "noodlepip-manager-"));
  await mkdir(join(root, "staging"));
  await writeFile(join(root, "previous-pack"), "previous verified bytes");
  const io: PackDownloadIO<string> = {
    approvedOrigins: ["https://packs.example.test"],
    maxPayloadBytes: 1024,
    async fetch() {
      return {
        status: 200,
        body: new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(new TextEncoder().encode("abc"));
            controller.close();
          },
        }),
      };
    },
    async createStaging() {
      await before("create");
      const directory = await mkdtemp(join(root, "staging", "attempt-"));
      const path = join(directory, "payload");
      const file = await open(path, "wx");
      return {
        async write(chunk) {
          await before("write");
          await file.writeFile(chunk);
        },
        async seal() {
          await file.close();
          return path;
        },
        async verify(snapshot, staged) {
          await before("verify");
          return verifyPackBlob(snapshot, await openAsBlob(staged));
        },
        async discard() {
          await before("discard");
          await file.close();
          await rm(directory, { recursive: true });
        },
      };
    },
  };
  try {
    await action({ io, root });
  } finally {
    assert.equal(
      await readFile(join(root, "previous-pack"), "utf8"),
      "previous verified bytes",
    );
    assert.equal(dirname(root), resolve(tmpdir()));
    assert.ok(basename(root).startsWith("noodlepip-manager-"));
    await rm(root, { recursive: true });
  }
}

test("one pack is busy while a different pack downloads independently", async () => {
  const entered = deferred();
  const release = deferred();
  let blocked = false;
  await withHost(
    async ({ io }) => {
      const manager = createPackDownloadManager((input) =>
        stagePackDownload(input, io),
      );
      const first = manager.startDownload(request);
      await entered.promise;
      assert.deepEqual(await manager.startDownload(request), {
        ok: false,
        reason: "busy",
        cleanup: { state: "not-needed" },
      });
      const other = await manager.startDownload({
        ...request,
        manifest: { ...manifest, packId: "other-pack" },
      });
      assert.equal(other.ok, true);
      if (other.ok) await other.discard();
      release.resolve();
      const result = await first;
      assert.equal(result.ok, true);
      if (result.ok) await result.discard();
    },
    async (step) => {
      if (step === "create" && !blocked) {
        blocked = true;
        entered.resolve();
        await release.promise;
      }
    },
  );
});

test("cancellation waits for a pending write and removal before releasing the pack", async () => {
  const entered = deferred();
  const release = deferred();
  const removing = deferred();
  const removed = deferred();
  await withHost(
    async ({ io, root }) => {
      const manager = createPackDownloadManager((input) =>
        stagePackDownload(input, io),
      );
      const running = manager.startDownload(request);
      await entered.promise;
      let settled = false;
      const cancellation = manager
        .cancelDownload(manifest.packId)
        .then((outcome) => {
          settled = true;
          return outcome;
        });
      await Promise.resolve();
      assert.equal(settled, false);
      assert.equal((await manager.startDownload(request)).ok, false);
      release.resolve();
      await removing.promise;
      assert.equal(settled, false);
      assert.equal((await readdir(join(root, "staging"))).length, 1);
      removed.resolve();
      assert.deepEqual(await cancellation, {
        state: "cancelled",
        cleanup: { state: "removed" },
      });
      assert.deepEqual(await running, {
        ok: false,
        reason: "cancelled",
        cleanup: { state: "removed" },
      });
      assert.deepEqual(await manager.cancelDownload(manifest.packId), {
        state: "not-active",
      });
      assert.deepEqual(await readdir(join(root, "staging")), []);
    },
    async (step) => {
      if (step === "write") {
        entered.resolve();
        await release.promise;
      }
      if (step === "discard") {
        removing.resolve();
        await removed.promise;
      }
    },
  );
});

test("caller abort is linked while storage is pending and the listener is removed on settlement", async () => {
  const entered = deferred();
  const release = deferred();
  const controller = new AbortController();
  await withHost(
    async ({ io, root }) => {
      const manager = createPackDownloadManager((input) =>
        stagePackDownload(input, io),
      );
      const running = manager.startDownload({
        ...request,
        signal: controller.signal,
      });
      await entered.promise;
      assert.equal(getEventListeners(controller.signal, "abort").length, 1);
      controller.abort();
      release.resolve();
      assert.deepEqual(await running, {
        ok: false,
        reason: "cancelled",
        cleanup: { state: "removed" },
      });
      assert.deepEqual(await readdir(join(root, "staging")), []);
      assert.equal(getEventListeners(controller.signal, "abort").length, 0);
    },
    async (step) => {
      if (step === "verify") {
        entered.resolve();
        await release.promise;
      }
    },
  );
});

test("cancellation after engine verification but before manager publication discards late success", async () => {
  const ready = deferred();
  const publish = deferred();
  await withHost(async ({ io, root }) => {
    const manager = createPackDownloadManager(async (input) => {
      const result = await stagePackDownload(input, io);
      ready.resolve();
      await publish.promise;
      return result;
    });
    const running = manager.startDownload(request);
    await ready.promise;
    const cancelled = manager.cancelDownload(manifest.packId);
    publish.resolve();
    assert.deepEqual(await running, {
      ok: false,
      reason: "cancelled",
      cleanup: { state: "removed" },
    });
    assert.deepEqual(await cancelled, {
      state: "cancelled",
      cleanup: { state: "removed" },
    });
    assert.deepEqual(await readdir(join(root, "staging")), []);
  });
});

test("failed cleanup keeps the pack busy until an explicit shared retry finishes", async () => {
  const entered = deferred();
  const release = deferred();
  const retrying = deferred();
  const retryRelease = deferred();
  let failRemoval = true;
  await withHost(
    async ({ io, root }) => {
      const manager = createPackDownloadManager((input) =>
        stagePackDownload(input, io),
      );
      const running = manager.startDownload(request);
      await entered.promise;
      const cancellation = manager.cancelDownload(manifest.packId);
      release.resolve();
      const result = await running;
      assert.equal(result.ok, false);
      if (result.ok) return;
      assert.equal(result.reason, "cancelled");
      assert.equal(result.cleanup.state, "failed");
      assert.deepEqual(await cancellation, {
        state: "cancelled",
        cleanup: result.cleanup,
      });
      const busy = await manager.startDownload(request);
      assert.equal(busy.ok, false);
      if (!busy.ok) assert.equal(busy.reason, "busy");
      if (result.cleanup.state !== "failed") return;
      await assert.rejects(result.cleanup.retry(), /Storage permission denied/);
      assert.deepEqual(await manager.cancelDownload(manifest.packId), {
        state: "cancelled",
        cleanup: result.cleanup,
      });
      failRemoval = false;
      const retries = [result.cleanup.retry(), result.cleanup.retry()];
      await retrying.promise;
      assert.equal((await manager.startDownload(request)).ok, false);
      retryRelease.resolve();
      await Promise.all(retries);
      assert.deepEqual(await readdir(join(root, "staging")), []);
      assert.deepEqual(await manager.cancelDownload(manifest.packId), {
        state: "not-active",
      });
      const next = await manager.startDownload(request);
      assert.equal(next.ok, true);
      if (next.ok) await next.discard();
    },
    async (step) => {
      if (step === "write") {
        entered.resolve();
        await release.promise;
      }
      if (step === "discard") {
        if (failRemoval) throw new Error("Storage permission denied");
        retrying.resolve();
        await retryRelease.promise;
      }
    },
  );
});

test("an unexpectedly rejecting downloader returns a named failure and releases its pack", async () => {
  await withHost(async ({ io }) => {
    let reject = true;
    const manager = createPackDownloadManager((input) => {
      if (reject) return Promise.reject(new Error("Port unavailable"));
      return stagePackDownload(input, io);
    });
    assert.deepEqual(await manager.startDownload(request), {
      ok: false,
      reason: "staging-failed",
      cleanup: { state: "unknown" },
    });
    assert.deepEqual(await manager.cancelDownload(manifest.packId), {
      state: "not-active",
    });
    reject = false;
    const result = await manager.startDownload(request);
    assert.equal(result.ok, true);
    if (result.ok) await result.discard();
  });
});

test("manifest identity is validated and snapshotted before caller mutation", async () => {
  const entered = deferred();
  const release = deferred();
  await withHost(
    async ({ io }) => {
      const manager = createPackDownloadManager((input) =>
        stagePackDownload(input, io),
      );
      const changed = { ...manifest };
      const running = manager.startDownload({ ...request, manifest: changed });
      changed.packId = "other-pack";
      await entered.promise;
      assert.deepEqual(await manager.cancelDownload(changed.packId), {
        state: "not-active",
      });
      assert.deepEqual(
        await manager.startDownload({
          ...request,
          manifest: { packId: manifest.packId },
        }),
        {
          ok: false,
          reason: "manifest-invalid",
          cleanup: { state: "not-needed" },
        },
      );
      const cancellation = manager.cancelDownload(manifest.packId);
      release.resolve();
      assert.deepEqual(await cancellation, {
        state: "cancelled",
        cleanup: { state: "removed" },
      });
      assert.equal((await running).ok, false);
    },
    async (step) => {
      if (step === "create") {
        entered.resolve();
        await release.promise;
      }
    },
  );
});

test("a pre-aborted request makes no staging attempt and a completed success cannot be cancelled", async () => {
  const controller = new AbortController();
  controller.abort();
  await withHost(async ({ io, root }) => {
    const manager = createPackDownloadManager((input) =>
      stagePackDownload(input, io),
    );
    assert.deepEqual(
      await manager.startDownload({ ...request, signal: controller.signal }),
      {
        ok: false,
        reason: "cancelled",
        cleanup: { state: "not-needed" },
      },
    );
    assert.deepEqual(await readdir(join(root, "staging")), []);
    const complete = await manager.startDownload(request);
    assert.equal(complete.ok, true);
    assert.deepEqual(await manager.cancelDownload(manifest.packId), {
      state: "not-active",
    });
    if (complete.ok) {
      assert.equal(await readFile(complete.staged, "utf8"), "abc");
      await complete.discard();
    }
    const liveController = new AbortController();
    const success = await manager.startDownload({
      ...request,
      signal: liveController.signal,
    });
    assert.equal(success.ok, true);
    assert.equal(getEventListeners(liveController.signal, "abort").length, 0);
    liveController.abort();
    if (success.ok) {
      assert.equal(await readFile(success.staged, "utf8"), "abc");
      await success.discard();
    }
  });
});

test("a failed discard of late success stays retryable without publishing staged bytes", async () => {
  const verified = deferred();
  const publish = deferred();
  let fail = true;
  await withHost(
    async ({ io, root }) => {
      const manager = createPackDownloadManager(async (input) => {
        const result = await stagePackDownload(input, io);
        verified.resolve();
        await publish.promise;
        return result;
      });
      const running = manager.startDownload(request);
      await verified.promise;
      const cancellation = manager.cancelDownload(manifest.packId);
      publish.resolve();
      const outcome = await running;
      assert.equal(outcome.ok, false);
      if (outcome.ok) return;
      assert.equal(outcome.reason, "cancelled");
      assert.equal(outcome.cleanup.state, "failed");
      assert.deepEqual(await cancellation, {
        state: "cancelled",
        cleanup: outcome.cleanup,
      });
      assert.equal((await manager.startDownload(request)).ok, false);
      fail = false;
      if (outcome.cleanup.state === "failed") await outcome.cleanup.retry();
      assert.deepEqual(await readdir(join(root, "staging")), []);
      assert.deepEqual(await manager.cancelDownload(manifest.packId), {
        state: "not-active",
      });
    },
    (step) => {
      if (step === "discard" && fail) throw new Error("Removal unavailable");
    },
  );
});

test("cancelling a pending body read removes its attempt and repeated cancellation shares cleanup", async () => {
  const reading = deferred();
  await withHost(async ({ io, root }) => {
    const manager = createPackDownloadManager((input) =>
      stagePackDownload(input, {
        ...io,
        async fetch() {
          return {
            status: 200,
            body: new ReadableStream<Uint8Array>(
              {
                pull() {
                  reading.resolve();
                  return new Promise<void>(() => {});
                },
              },
              { highWaterMark: 0 },
            ),
          };
        },
      }),
    );
    const running = manager.startDownload(request);
    await reading.promise;
    const outcomes = await Promise.all([
      manager.cancelDownload(manifest.packId),
      manager.cancelDownload(manifest.packId),
    ]);
    assert.deepEqual(outcomes, [
      { state: "cancelled", cleanup: { state: "removed" } },
      { state: "cancelled", cleanup: { state: "removed" } },
    ]);
    assert.equal((await running).ok, false);
    assert.deepEqual(await readdir(join(root, "staging")), []);
  });
});

test("listener cleanup uses the original signal even if the caller replaces its request signal", async () => {
  await withHost(async ({ io }) => {
    const a = new AbortController();
    const b = new AbortController();
    const mutable = { ...request, signal: a.signal };
    const manager = createPackDownloadManager((input) =>
      stagePackDownload(input, io),
    );
    const pending = manager.startDownload(mutable);
    mutable.signal = b.signal;
    const outcome = await pending;
    assert.equal(outcome.ok, true);
    if (outcome.ok) await outcome.discard();
    assert.equal(getEventListeners(a.signal, "abort").length, 0);
    assert.equal(getEventListeners(b.signal, "abort").length, 0);
  });
});
