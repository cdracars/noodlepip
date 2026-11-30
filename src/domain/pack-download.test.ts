import assert from "node:assert/strict";
import { openAsBlob, statSync } from "node:fs";
import {
  mkdir,
  mkdtemp,
  open,
  readdir,
  readFile,
  rm,
  writeFile,
  type FileHandle,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative, resolve } from "node:path";
import test from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { verifyPackBlob } from "../platform/pack-integrity.web.ts";
import type { ContentPackManifest } from "./content-pack-types.ts";
import {
  stagePackDownload,
  type PackDownloadIO,
  type PackDownloadProgress,
  type PackDownloadRequest,
} from "./pack-download.ts";

// Published SHA-256 vector for the three ASCII bytes "abc" (FIPS 180-2 example).
const abcSha256 =
  "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";
const published: ContentPackManifest = {
  packId: "starter-pack",
  version: "1.0.0",
  title: "Starter pack",
  description: "Download fixture",
  sizeBytes: 3,
  sha256: abcSha256,
  license: "MIT",
  cardCount: 1,
  minAppVersion: "0.18.0",
};
const rootPrefix = "noodlepip-pack-download-";

/** Removes only the directory created here, directly under the OS temp directory. */
async function withOwnedRoot(action: (root: string) => Promise<void>) {
  const root = await mkdtemp(join(tmpdir(), rootPrefix));
  try {
    await action(root);
  } finally {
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

function chunkedBody(chunks: readonly string[]) {
  const pending = chunks.map((chunk) => new TextEncoder().encode(chunk));
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      const next = pending.shift();
      if (next) controller.enqueue(next);
      else controller.close();
    },
  });
}

test(
  "a chunked payload is written only to its own staging attempt, reported against the snapshotted manifest size, and returned after size and SHA-256 verify",
  { timeout: 10_000 },
  async () => {
    await withOwnedRoot(async (root) => {
      const existing = {
        "library.json": "personal library",
        "packs/starter-pack/active.json": "active pack",
      };
      await mkdir(join(root, "packs", "starter-pack"), { recursive: true });
      await mkdir(join(root, "staging"));
      for (const [path, content] of Object.entries(existing))
        await writeFile(join(root, path), content, { flag: "wx" });

      const url = "https://packs.example.test/starter/payload.json";
      const callerManifest: Record<string, unknown> = { ...published };
      const requests: string[] = [];
      const attempts: string[] = [];
      const progress: (PackDownloadProgress & { bytesOnDisk: number })[] = [];
      const verified: unknown[] = [];
      let handle: FileHandle | undefined;
      let stagedPath = "";
      let discards = 0;

      const io: PackDownloadIO<string> = {
        approvedOrigins: ["https://packs.example.test"],
        maxPayloadBytes: 1024,
        fetch: async (requested: string) => {
          requests.push(requested);
          // The caller's object changes mid-download; the snapshot must not.
          callerManifest.sizeBytes = 999;
          callerManifest.sha256 = "0".repeat(64);
          return { status: 200, body: chunkedBody(["a", "bc"]) };
        },
        createStaging: async (packId: string) => {
          attempts.push(packId);
          const directory = await mkdtemp(join(root, "staging", "attempt-"));
          stagedPath = join(directory, "payload");
          const opened = await open(stagedPath, "wx");
          handle = opened;
          return {
            write: async (chunk: Uint8Array) => {
              await opened.writeFile(chunk);
            },
            seal: async () => {
              await opened.close();
              return stagedPath;
            },
            verify: async (manifest: ContentPackManifest, staged: string) => {
              verified.push({ manifest, staged, sealed: opened.fd === -1 });
              return verifyPackBlob(manifest, await openAsBlob(staged));
            },
            discard: async () => {
              discards += 1;
            },
          };
        },
      };

      try {
        const outcome = await stagePackDownload(
          {
            manifest: callerManifest,
            url,
            onProgress: (report: PackDownloadProgress) => {
              progress.push({
                ...report,
                bytesOnDisk: statSync(stagedPath).size,
              });
            },
          },
          io,
        );

        assert.equal(outcome.ok, true, JSON.stringify(outcome));
        assert.deepEqual(outcome.manifest, published);
        assert.equal(outcome.staged, stagedPath);
        assert.deepEqual(requests, [url]);
        assert.deepEqual(attempts, ["starter-pack"]);
        assert.deepEqual(progress, [
          { bytesWritten: 1, totalBytes: 3, percent: 33, bytesOnDisk: 1 },
          { bytesWritten: 3, totalBytes: 3, percent: 100, bytesOnDisk: 3 },
        ]);
        assert.deepEqual(verified, [
          { manifest: published, staged: stagedPath, sealed: true },
        ]);
        assert.equal(discards, 0);
        assert.deepEqual(await filesUnder(root), {
          ...existing,
          [relative(root, stagedPath).replaceAll("\\", "/")]: "abc",
        });
      } finally {
        await handle?.close();
      }
    });
  },
);

// Boundary harness: a real filesystem host and real streams under an owned root.

const origin = "https://packs.example.test";
const payloadUrl = `${origin}/starter/payload.json`;
type Fetch = PackDownloadIO<string>["fetch"];
type Step = "create" | "write" | "seal" | "verify" | "discard";

interface HostOptions {
  readonly respond?: Fetch;
  /** Runs before the real step: throwing fails it, a pending promise delays it. */
  readonly before?: (step: Step) => void | Promise<void>;
}

async function createHost(root: string, options: HostOptions) {
  await mkdir(join(root, "staging"));
  const log: string[] = [];
  const requests: { url: string; init: Parameters<Fetch>[1] }[] = [];
  const handles: FileHandle[] = [];
  async function step<V>(name: Step, run: () => Promise<V>) {
    log.push(name);
    await options.before?.(name);
    const value = await run();
    log.push(`${name} done`);
    return value;
  }
  const io: PackDownloadIO<string> = {
    approvedOrigins: [origin],
    maxPayloadBytes: 1024,
    fetch: async (url, init) => {
      requests.push({ url, init });
      if (options.respond) return options.respond(url, init);
      return { status: 200, body: chunkedBody(["a", "bc"]) };
    },
    createStaging: () =>
      step("create", async () => {
        const directory = await mkdtemp(join(root, "staging", "attempt-"));
        const path = join(directory, "payload");
        const handle = await open(path, "wx");
        handles.push(handle);
        return {
          write: (chunk: Uint8Array) =>
            step("write", () => handle.writeFile(chunk)),
          seal: () =>
            step("seal", async () => {
              await handle.close();
              return path;
            }),
          verify: (manifest: ContentPackManifest, staged: string) =>
            step("verify", async () =>
              verifyPackBlob(manifest, await openAsBlob(staged)),
            ),
          discard: () =>
            step("discard", async () => {
              await handle.close();
              await rm(directory, { recursive: true });
            }),
        };
      }),
  };
  return {
    io,
    log,
    requests,
    attemptsLeft: () => readdir(join(root, "staging")),
    close: () => Promise.all(handles.map((handle) => handle.close())),
  };
}
type Host = Awaited<ReturnType<typeof createHost>>;

async function withHost(
  options: HostOptions,
  action: (host: Host) => Promise<void>,
) {
  await withOwnedRoot(async (root) => {
    const host = await createHost(root, options);
    try {
      await action(host);
    } finally {
      await host.close();
    }
  });
}

/** Fails, rather than hanging the owned-root cleanup, if a promise never settles. */
async function within<V>(promise: Promise<V>): Promise<V> {
  const timer = new AbortController();
  try {
    return await Promise.race([
      promise,
      delay(1000, undefined, { signal: timer.signal }).then(() =>
        assert.fail("did not settle"),
      ),
    ]);
  } finally {
    timer.abort();
  }
}

function download(host: Host, overrides: Partial<PackDownloadRequest> = {}) {
  const outcome = within(
    stagePackDownload(
      { manifest: { ...published }, url: payloadUrl, ...overrides },
      host.io,
    ),
  );
  // A test that fails before awaiting this must not leak a second rejection.
  void outcome.catch(() => {});
  return outcome;
}

/** A real stream that records cancellation; "open" never signals its end. */
function trackedBody(chunks: readonly string[], end: "close" | "open") {
  const pending = chunks.map((chunk) => new TextEncoder().encode(chunk));
  const body = {
    cancelled: false,
    stream: new ReadableStream<Uint8Array>({
      pull(controller) {
        const next = pending.shift();
        if (next) controller.enqueue(next);
        else if (end === "close") controller.close();
      },
      cancel() {
        body.cancelled = true;
      },
    }),
  };
  return body;
}

const removed = (reason: string) => ({
  ok: false,
  reason,
  cleanup: { state: "removed" },
});

test("a chunk that would pass the manifest size is not written, and the request is aborted and its attempt removed", async () => {
  const body = trackedBody(["ab", "cd"], "open");
  await withHost(
    { respond: async () => ({ status: 200, body: body.stream }) },
    async (host) => {
      const reports: number[] = [];
      const outcome = await download(host, {
        onProgress: (report) => reports.push(report.bytesWritten),
      });
      assert.deepEqual(outcome, removed("size-mismatch"));
      assert.deepEqual(reports, [2]);
      assert.deepEqual(host.log, [
        "create",
        "create done",
        "write",
        "write done",
        "discard",
        "discard done",
      ]);
      assert.equal(host.requests[0].init.signal.aborted, true);
      assert.equal(body.cancelled, true);
      assert.deepEqual(await host.attemptsLeft(), []);
    },
  );
});

test("a transfer that ends early is a size mismatch without sealing or verifying, and its attempt is removed", async () => {
  await withHost(
    { respond: async () => ({ status: 200, body: chunkedBody(["a"]) }) },
    async (host) => {
      assert.deepEqual(await download(host), removed("size-mismatch"));
      assert.deepEqual(host.log, [
        "create",
        "create done",
        "write",
        "write done",
        "discard",
        "discard done",
      ]);
      assert.equal(host.requests[0].init.signal.aborted, true);
      assert.deepEqual(await host.attemptsLeft(), []);
    },
  );
});

test("complete bytes with the wrong SHA-256 are a hash mismatch, and the request is aborted and its attempt removed", async () => {
  await withHost(
    { respond: async () => ({ status: 200, body: chunkedBody(["abd"]) }) },
    async (host) => {
      assert.deepEqual(await download(host), removed("hash-mismatch"));
      assert.deepEqual(host.log.slice(-4), [
        "verify",
        "verify done",
        "discard",
        "discard done",
      ]);
      assert.equal(host.requests[0].init.signal.aborted, true);
      assert.deepEqual(await host.attemptsLeft(), []);
    },
  );
});

test("bytes are counted before the sink takes each chunk, so a sink that transfers the buffer cannot change the total", async () => {
  await withHost({}, async (host) => {
    const io: PackDownloadIO<string> = {
      ...host.io,
      createStaging: async (packId) => {
        const attempt = await host.io.createStaging(packId);
        return {
          ...attempt,
          write: async (chunk) => {
            await attempt.write(chunk);
            structuredClone(chunk, { transfer: [chunk.buffer as ArrayBuffer] });
          },
        };
      },
    };
    const reports: number[] = [];
    const outcome = await download(
      { ...host, io },
      { onProgress: (report) => reports.push(report.bytesWritten) },
    );
    assert.equal(outcome.ok, true, JSON.stringify(outcome));
    assert.deepEqual(reports, [1, 3]);
  });
});

test("empty chunks are neither written nor reported", async () => {
  await withHost(
    {
      respond: async () => ({
        status: 200,
        body: chunkedBody(["", "abc", ""]),
      }),
    },
    async (host) => {
      const reports: number[] = [];
      const outcome = await download(host, {
        onProgress: (report) => reports.push(report.bytesWritten),
      });
      assert.equal(outcome.ok, true, JSON.stringify(outcome));
      assert.deepEqual(reports, [3]);
      assert.equal(host.log.filter((entry) => entry === "write").length, 1);
    },
  );
});

/** Nothing was requested and nothing was staged. */
function assertUntouched(host: Host) {
  assert.deepEqual(host.requests, []);
  assert.deepEqual(host.log, []);
}

const refused = (reason: string) => ({
  ok: false,
  reason,
  cleanup: { state: "not-needed" },
});

test("an invalid manifest is refused before any request or staging, without repeating its text", async () => {
  await withHost({}, async (host) => {
    for (const manifest of [
      null,
      { ...published, packId: "../private-marker" },
      { ...published, "private-marker": "private-marker" },
      { ...published, sizeBytes: 1.5 },
      { ...published, sizeBytes: Number.MAX_SAFE_INTEGER + 1 },
    ]) {
      const outcome = await download(host, { manifest });
      assert.deepEqual(outcome, refused("manifest-invalid"));
    }
    assertUntouched(host);
  });
});

test("a pack larger than the host cap, or an unusable cap, is refused before any request or staging", async () => {
  await withHost({}, async (host) => {
    for (const maxPayloadBytes of [
      2,
      0,
      -1,
      3.5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.MAX_SAFE_INTEGER + 1,
    ]) {
      const capped = { ...host, io: { ...host.io, maxPayloadBytes } };
      assert.deepEqual(
        await download(capped),
        refused("input-over-cap"),
        String(maxPayloadBytes),
      );
    }
    assertUntouched(host);
    const exact = { ...host, io: { ...host.io, maxPayloadBytes: 3 } };
    assert.equal((await download(exact)).ok, true);
  });
});

test("only a plain HTTPS URL on an exactly approved origin is requested", async () => {
  await withHost({}, async (host) => {
    const path = "packs.example.test/starter/payload.json";
    for (const url of [
      "not a url",
      "/starter/payload.json",
      `http://${path}`,
      "file:///starter/payload.json",
      `blob:${payloadUrl}`,
      "data:text/plain,abc",
      `https://user@${path}`,
      `https://:secret@${path}`,
      `${payloadUrl}?`,
      `${payloadUrl}?token=secret`,
      `${payloadUrl}#`,
      `${payloadUrl}#part`,
      `https://other.${path}`,
      "https://packs.example.test.attacker.test/payload.json",
      "https://packs.example.test@attacker.test/payload.json",
      "https://packs.example.test:8443/starter/payload.json",
      "https://packs.example.test./starter/payload.json",
    ]) {
      assert.deepEqual(
        await download(host, { url }),
        refused("url-not-approved"),
        url,
      );
    }
    for (const approvedOrigins of [[], [`${origin}/`], [payloadUrl]]) {
      const strict = { ...host, io: { ...host.io, approvedOrigins } };
      assert.deepEqual(await download(strict), refused("url-not-approved"));
    }
    assertUntouched(host);
    const spelled = "HTTPS://PACKS.EXAMPLE.TEST:443/starter/payload.json";
    assert.equal((await download(host, { url: spelled })).ok, true);
    assert.deepEqual(
      host.requests.map((request) => request.url),
      [payloadUrl],
    );
  });
});

test("the one request is an uncredentialed GET that refuses redirects and carries only a live abort signal", async () => {
  await withHost({}, async (host) => {
    assert.equal((await download(host)).ok, true);
    assert.equal(host.requests.length, 1);
    const { signal, ...settings } = host.requests[0].init;
    assert.deepEqual(settings, {
      method: "GET",
      credentials: "omit",
      redirect: "error",
    });
    assert.ok(signal instanceof AbortSignal);
    assert.equal(signal.aborted, false);
  });
});

test("a rejected or throwing request is a named failure with nothing staged and the signal aborted", async () => {
  const failures: Fetch[] = [
    async () => Promise.reject(new TypeError("redirect refused")),
    () => {
      throw new TypeError("offline");
    },
  ];
  for (const respond of failures)
    await withHost({ respond }, async (host) => {
      assert.deepEqual(await download(host), refused("request-failed"));
      assert.deepEqual(host.log, []);
      assert.equal(host.requests[0].init.signal.aborted, true);
    });
});

test("any status other than 200 is refused before staging, with the body cancelled and the request aborted", async () => {
  for (const status of [0, 201, 204, 206, 302, 404, 500]) {
    const body = trackedBody(["abc"], "open");
    await withHost(
      { respond: async () => ({ status, body: body.stream }) },
      async (host) => {
        assert.deepEqual(await download(host), refused("http-status"));
        assert.deepEqual(host.log, [], String(status));
        assert.equal(body.cancelled, true);
        assert.equal(host.requests[0].init.signal.aborted, true);
      },
    );
  }
});

test("a missing or already locked body is a transfer failure with nothing staged", async () => {
  const locked = chunkedBody(["abc"]);
  locked.getReader();
  for (const body of [null, locked])
    await withHost(
      { respond: async () => ({ status: 200, body }) },
      async (host) => {
        assert.deepEqual(await download(host), refused("transfer-failed"));
        assert.deepEqual(host.log, []);
        assert.equal(host.requests[0].init.signal.aborted, true);
      },
    );
});

test("a body that errors part way is a transfer failure, and its attempt is removed", async () => {
  let sent = false;
  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (sent) controller.error(new Error("connection lost"));
      else controller.enqueue(new TextEncoder().encode("a"));
      sent = true;
    },
  });
  await withHost(
    { respond: async () => ({ status: 200, body }) },
    async (host) => {
      assert.deepEqual(await download(host), removed("transfer-failed"));
      assert.equal(host.requests[0].init.signal.aborted, true);
      assert.deepEqual(await host.attemptsLeft(), []);
    },
  );
});

const failAt = (failing: Step) => (step: Step) => {
  if (step === failing) throw new Error(`${failing} failed`);
};

test("a staging attempt that cannot be created is a staging failure, with the body cancelled and the request aborted", async () => {
  const body = trackedBody(["abc"], "open");
  await withHost(
    {
      respond: async () => ({ status: 200, body: body.stream }),
      before: failAt("create"),
    },
    async (host) => {
      assert.deepEqual(await download(host), {
        ok: false,
        reason: "staging-failed",
        cleanup: { state: "unknown" },
      });
      assert.equal(body.cancelled, true);
      assert.equal(host.requests[0].init.signal.aborted, true);
    },
  );
});

test("a rejected write is a staging failure: nothing is reported or verified and the attempt is removed", async () => {
  await withHost({ before: failAt("write") }, async (host) => {
    const reports: unknown[] = [];
    const outcome = await download(host, {
      onProgress: (report) => reports.push(report),
    });
    assert.deepEqual(outcome, removed("staging-failed"));
    assert.deepEqual(reports, []);
    assert.deepEqual(host.log, [
      "create",
      "create done",
      "write",
      "discard",
      "discard done",
    ]);
    assert.equal(host.requests[0].init.signal.aborted, true);
    assert.deepEqual(await host.attemptsLeft(), []);
  });
});

test("a rejected seal is a staging failure: nothing is verified and the attempt is removed", async () => {
  await withHost({ before: failAt("seal") }, async (host) => {
    assert.deepEqual(await download(host), removed("staging-failed"));
    assert.equal(host.log.includes("verify"), false);
    assert.equal(host.requests[0].init.signal.aborted, true);
    assert.deepEqual(await host.attemptsLeft(), []);
  });
});

test("a verification that rejects is a staging failure, and the attempt is removed", async () => {
  await withHost({ before: failAt("verify") }, async (host) => {
    assert.deepEqual(await download(host), removed("staging-failed"));
    assert.equal(host.requests[0].init.signal.aborted, true);
    assert.deepEqual(await host.attemptsLeft(), []);
  });
});

test("a failed cleanup keeps the original reason, reports the error and leaves a retry that removes the attempt", async () => {
  const refusal = new Error("locked");
  let locked = true;
  await withHost(
    {
      respond: async () => ({ status: 200, body: chunkedBody(["abd"]) }),
      before: (step) => {
        if (step === "discard" && locked) throw refusal;
      },
    },
    async (host) => {
      const outcome = await download(host);
      assert.equal(outcome.ok, false);
      assert.equal(outcome.reason, "hash-mismatch");
      assert.equal(outcome.cleanup.state, "failed");
      assert.equal(outcome.cleanup.error, refusal);
      assert.equal((await host.attemptsLeft()).length, 1);
      await assert.rejects(within(outcome.cleanup.retry()), refusal);
      assert.equal((await host.attemptsLeft()).length, 1);
      locked = false;
      await within(outcome.cleanup.retry());
      assert.deepEqual(await host.attemptsLeft(), []);
    },
  );
});

/** A controllable pause at a boundary step. */
function gate() {
  const entered = Promise.withResolvers<void>();
  const released = Promise.withResolvers<void>();
  return {
    entered: entered.promise,
    release: () => released.resolve(),
    fail: (error: Error) => released.reject(error),
    hold() {
      entered.resolve();
      return released.promise;
    },
  };
}

const discards = (host: Host) =>
  host.log.filter((entry) => entry === "discard").length;

test("concurrent retries share one removal, a failed retry can be repeated, and later calls do nothing", async () => {
  let pause: ReturnType<typeof gate> | undefined;
  await withHost(
    {
      respond: async () => ({ status: 200, body: chunkedBody(["abd"]) }),
      before: (step) => {
        if (step !== "discard") return;
        if (!pause) throw new Error("first removal failed");
        return pause.hold();
      },
    },
    async (host) => {
      const outcome = await download(host);
      assert.equal(outcome.ok, false);
      assert.equal(outcome.cleanup.state, "failed");
      const { retry } = outcome.cleanup;

      pause = gate();
      const failing = [retry(), retry()];
      await within(pause.entered);
      pause.fail(new Error("still locked"));
      for (const attempt of failing)
        await assert.rejects(within(attempt), /still locked/);
      assert.equal(discards(host), 2);

      pause = gate();
      const succeeding = [retry(), retry()];
      await within(pause.entered);
      pause.release();
      await within(Promise.all(succeeding));
      await within(retry());
      assert.equal(discards(host), 3);
      assert.deepEqual(await host.attemptsLeft(), []);
    },
  );
});

test("discarding a verified attempt is shared between concurrent callers and happens once", async () => {
  await withHost({}, async (host) => {
    const outcome = await download(host);
    assert.equal(outcome.ok, true, JSON.stringify(outcome));
    await within(Promise.all([outcome.discard(), outcome.discard()]));
    await within(outcome.discard());
    assert.equal(discards(host), 1);
    assert.deepEqual(await host.attemptsLeft(), []);
  });
});

test("a signal that is already aborted cancels before any request or staging", async () => {
  await withHost({}, async (host) => {
    const outcome = await download(host, { signal: AbortSignal.abort() });
    assert.deepEqual(outcome, refused("cancelled"));
    assertUntouched(host);
  });
});

test("cancelling a pending request settles without waiting for it, and a late response is cancelled and never staged", async () => {
  for (const late of ["response", "rejection"]) {
    const sent = gate();
    const caller = new AbortController();
    const body = trackedBody(["abc"], "open");
    await withHost(
      {
        respond: async () => {
          await sent.hold();
          return { status: 200, body: body.stream };
        },
      },
      async (host) => {
        const pending = download(host, { signal: caller.signal });
        await within(sent.entered);
        caller.abort();
        assert.deepEqual(await pending, refused("cancelled"));
        assert.equal(host.requests[0].init.signal.aborted, true);
        if (late === "response") sent.release();
        else sent.fail(new Error("late failure"));
        await delay(10);
        assert.equal(body.cancelled, late === "response");
        assert.deepEqual(host.log, []);
      },
    );
  }
});

function stillPending(promise: Promise<unknown>) {
  return Promise.race([
    promise.then(
      () => false,
      () => false,
    ),
    delay(20).then(() => true),
  ]);
}

test("cancelling while staging is being created releases the request at once, then removes the late attempt", async () => {
  const creating = gate();
  const caller = new AbortController();
  const body = trackedBody(["abc"], "open");
  await withHost(
    {
      respond: async () => ({ status: 200, body: body.stream }),
      before: (step) => (step === "create" ? creating.hold() : undefined),
    },
    async (host) => {
      const pending = download(host, { signal: caller.signal });
      await within(creating.entered);
      caller.abort();
      assert.equal(host.requests[0].init.signal.aborted, true);
      assert.equal(body.cancelled, true);
      assert.equal(await stillPending(pending), true);
      creating.release();
      assert.deepEqual(await pending, removed("cancelled"));
      assert.deepEqual(host.log, [
        "create",
        "create done",
        "discard",
        "discard done",
      ]);
      assert.deepEqual(await host.attemptsLeft(), []);
    },
  );
});

test("a cancellation seen between the response and staging creates nothing", async () => {
  const caller = new AbortController();
  const body = trackedBody(["abc"], "open");
  await withHost(
    {
      respond: async () => ({
        get status() {
          caller.abort();
          return 200;
        },
        body: body.stream,
      }),
    },
    async (host) => {
      const outcome = await download(host, { signal: caller.signal });
      assert.deepEqual(outcome, refused("cancelled"));
      assert.deepEqual(host.log, []);
      assert.equal(body.cancelled, true);
    },
  );
});

test("cancelling a pending read, even after every byte arrived, is a cancellation and never a success", async () => {
  for (const chunks of [["a"], ["abc"]]) {
    const caller = new AbortController();
    const body = trackedBody(chunks, "open");
    await withHost(
      { respond: async () => ({ status: 200, body: body.stream }) },
      async (host) => {
        const written = gate();
        const pending = download(host, {
          signal: caller.signal,
          onProgress: () => void written.hold(),
        });
        await within(written.entered);
        await delay(10);
        caller.abort();
        assert.deepEqual(await pending, removed("cancelled"));
        assert.equal(body.cancelled, true);
        assert.equal(host.log.includes("seal"), false);
        assert.deepEqual(await host.attemptsLeft(), []);
      },
    );
  }
});

test("cancelling during a write keeps staging until the write finishes, then removes it without reporting progress", async () => {
  const writing = gate();
  const caller = new AbortController();
  const body = trackedBody(["abc"], "open");
  await withHost(
    {
      respond: async () => ({ status: 200, body: body.stream }),
      before: (step) => (step === "write" ? writing.hold() : undefined),
    },
    async (host) => {
      const reports: unknown[] = [];
      const pending = download(host, {
        signal: caller.signal,
        onProgress: (report) => reports.push(report),
      });
      await within(writing.entered);
      caller.abort();
      assert.equal(body.cancelled, true);
      assert.equal(await stillPending(pending), true);
      assert.equal(discards(host), 0);
      writing.release();
      assert.deepEqual(await pending, removed("cancelled"));
      assert.deepEqual(reports, []);
      assert.deepEqual(host.log, [
        "create",
        "create done",
        "write",
        "write done",
        "discard",
        "discard done",
      ]);
      assert.deepEqual(await host.attemptsLeft(), []);
    },
  );
});

test("cancelling during seal waits for it, skips verification and removes the attempt", async () => {
  const sealing = gate();
  const caller = new AbortController();
  await withHost(
    { before: (step) => (step === "seal" ? sealing.hold() : undefined) },
    async (host) => {
      const pending = download(host, { signal: caller.signal });
      await within(sealing.entered);
      caller.abort();
      assert.equal(await stillPending(pending), true);
      assert.equal(discards(host), 0);
      sealing.release();
      assert.deepEqual(await pending, removed("cancelled"));
      assert.equal(host.log.includes("verify"), false);
      assert.deepEqual(await host.attemptsLeft(), []);
    },
  );
});

test("cancelling during verification never publishes success, and removal waits for verification to finish", async () => {
  const verifying = gate();
  const caller = new AbortController();
  await withHost(
    { before: (step) => (step === "verify" ? verifying.hold() : undefined) },
    async (host) => {
      const pending = download(host, { signal: caller.signal });
      await within(verifying.entered);
      caller.abort();
      assert.equal(await stillPending(pending), true);
      assert.equal(discards(host), 0);
      verifying.release();
      assert.deepEqual(await pending, removed("cancelled"));
      assert.deepEqual(host.log.slice(-4), [
        "verify",
        "verify done",
        "discard",
        "discard done",
      ]);
      assert.deepEqual(await host.attemptsLeft(), []);
    },
  );
});

test("a step that rejects after the caller cancelled is reported as cancelled", async () => {
  for (const interrupted of ["create", "write", "seal", "verify"] as const) {
    const paused = gate();
    const caller = new AbortController();
    await withHost(
      {
        before: (step) => (step === interrupted ? paused.hold() : undefined),
      },
      async (host) => {
        const pending = download(host, { signal: caller.signal });
        await within(paused.entered);
        caller.abort();
        paused.fail(new Error("interrupted"));
        const expected =
          interrupted === "create"
            ? { ok: false, reason: "cancelled", cleanup: { state: "unknown" } }
            : removed("cancelled");
        assert.deepEqual(await pending, expected, interrupted);
        assert.deepEqual(await host.attemptsLeft(), []);
      },
    );
  }
});

test("the caller's signal is released on every outcome, so a later abort changes nothing", async () => {
  for (const chunks of [["abc"], ["abd"]]) {
    const caller = new AbortController();
    let listeners = 0;
    const signal = caller.signal;
    const add = signal.addEventListener.bind(signal);
    const drop = signal.removeEventListener.bind(signal);
    signal.addEventListener = (...args: Parameters<typeof add>) => {
      listeners += 1;
      add(...args);
    };
    signal.removeEventListener = (...args: Parameters<typeof drop>) => {
      listeners -= 1;
      drop(...args);
    };
    await withHost(
      { respond: async () => ({ status: 200, body: chunkedBody(chunks) }) },
      async (host) => {
        const outcome = await download(host, { signal });
        const internal = host.requests[0].init.signal;
        const abortedAtSettlement = internal.aborted;
        const logged = [...host.log];
        assert.equal(listeners, 0);
        caller.abort();
        await delay(10);
        assert.equal(internal.aborted, abortedAtSettlement);
        assert.equal(abortedAtSettlement, !outcome.ok);
        assert.deepEqual(host.log, logged);
        assert.equal((await host.attemptsLeft()).length, outcome.ok ? 1 : 0);
      },
    );
  }
});

test("a progress observer that throws is ignored and still receives later reports", async () => {
  await withHost({}, async (host) => {
    const seen: number[] = [];
    const outcome = await download(host, {
      onProgress: (report) => {
        seen.push(report.bytesWritten);
        throw new Error("observer broke");
      },
    });
    assert.equal(outcome.ok, true, JSON.stringify(outcome));
    assert.deepEqual(seen, [1, 3]);
    assert.equal(host.requests[0].init.signal.aborted, false);
  });
});

test("an observer that cancels, even on the final report, gets a cancellation and no later report", async () => {
  for (const cancelAt of [1, 3]) {
    const caller = new AbortController();
    await withHost({}, async (host) => {
      const seen: number[] = [];
      const outcome = await download(host, {
        signal: caller.signal,
        onProgress: (report) => {
          seen.push(report.bytesWritten);
          if (report.bytesWritten === cancelAt) caller.abort();
        },
      });
      assert.deepEqual(outcome, removed("cancelled"));
      assert.equal(seen.at(-1), cancelAt);
      assert.equal(host.log.includes("seal"), false);
      assert.deepEqual(await host.attemptsLeft(), []);
    });
  }
});

test("a cancellation that arrives during cleanup does not replace the original reason, even when cleanup fails", async () => {
  for (const removalFails of [false, true]) {
    const removing = gate();
    const caller = new AbortController();
    await withHost(
      {
        respond: async () => ({ status: 200, body: chunkedBody(["abd"]) }),
        before: (step) => (step === "discard" ? removing.hold() : undefined),
      },
      async (host) => {
        const pending = download(host, { signal: caller.signal });
        await within(removing.entered);
        caller.abort();
        if (removalFails) removing.fail(new Error("locked"));
        else removing.release();
        const outcome = await pending;
        assert.equal(outcome.ok, false);
        assert.equal(outcome.reason, "hash-mismatch");
        assert.equal(
          outcome.cleanup.state,
          removalFails ? "failed" : "removed",
        );
      },
    );
  }
});

test("a cancellation keeps its reason when cleanup fails", async () => {
  const writing = gate();
  const caller = new AbortController();
  await withHost(
    {
      before: (step) => {
        if (step === "write") return writing.hold();
        if (step === "discard") throw new Error("locked");
      },
    },
    async (host) => {
      const pending = download(host, { signal: caller.signal });
      await within(writing.entered);
      caller.abort();
      writing.release();
      const outcome = await pending;
      assert.equal(outcome.ok, false);
      assert.equal(outcome.reason, "cancelled");
      assert.equal(outcome.cleanup.state, "failed");
      assert.equal((await host.attemptsLeft()).length, 1);
    },
  );
});

test("simultaneous downloads of one pack use separate attempts, and one failing leaves the other's bytes intact", async () => {
  const bodies = [["a", "bc"], ["abd"], ["ab", "c"]];
  const writing = gate();
  let writes = 0;
  await withHost(
    {
      respond: async () => ({
        status: 200,
        body: chunkedBody(bodies.shift() ?? []),
      }),
      before: (step) => {
        if (step !== "write") return;
        // No write proceeds until all three attempts are inside one.
        if (++writes === 3) writing.release();
        return writing.hold();
      },
    },
    async (host) => {
      const [first, wrong, third] = await Promise.all([
        download(host),
        download(host),
        download(host),
      ]);
      assert.equal(first.ok, true, JSON.stringify(first));
      assert.deepEqual(wrong, removed("hash-mismatch"));
      assert.equal(third.ok, true, JSON.stringify(third));
      assert.notEqual(first.staged, third.staged);
      assert.equal((await host.attemptsLeft()).length, 2);
      for (const kept of [first, third])
        assert.equal(await readFile(kept.staged, "utf8"), "abc");
      await within(first.discard());
      assert.equal(await readFile(third.staged, "utf8"), "abc");
      assert.equal((await host.attemptsLeft()).length, 1);
    },
  );
});

test("a chunk that is not bytes is a transfer failure and is never handed to staging", async () => {
  const text = new ReadableStream<string>({
    start(controller) {
      controller.enqueue("far more text than the manifest allows");
    },
  });
  const body = text as ReadableStream<unknown> as ReadableStream<Uint8Array>;
  await withHost(
    { respond: async () => ({ status: 200, body }) },
    async (host) => {
      assert.deepEqual(await download(host), removed("transfer-failed"));
      assert.equal(host.log.includes("write"), false);
      assert.deepEqual(await host.attemptsLeft(), []);
    },
  );
});

test("failed creation cannot claim cleanup when the factory left a partial attempt without a handle", async () => {
  await withOwnedRoot(async (root) => {
    const host = await createHost(root, {});
    const partial = join(root, "staging", "partial");
    const io: PackDownloadIO<string> = {
      ...host.io,
      createStaging: async () => {
        await writeFile(partial, "partial bytes", { flag: "wx" });
        throw new Error("Creation failed before returning ownership.");
      },
    };
    const outcome = await download({ ...host, io });
    assert.equal(await readFile(partial, "utf8"), "partial bytes");
    assert.deepEqual(outcome, {
      ok: false,
      reason: "staging-failed",
      cleanup: { state: "unknown" },
    });
  });
});

test("the response reader lock is released when staging creation fails", async () => {
  const body = trackedBody(["abc"], "open");
  await withHost(
    {
      respond: async () => ({ status: 200, body: body.stream }),
      before: failAt("create"),
    },
    async (host) => {
      await download(host);
      assert.equal(body.cancelled, true);
      assert.equal(body.stream.locked, false);
    },
  );
});

test("empty userinfo cannot be normalized into an approved uncredentialed URL", async () => {
  await withHost({}, async (host) => {
    for (const url of [
      "https://@packs.example.test/starter/payload.json",
      "https://:@packs.example.test/starter/payload.json",
      " https://:@packs.example.test/starter/payload.json",
    ]) {
      assert.deepEqual(
        await download(host, { url }),
        refused("url-not-approved"),
      );
    }
    assertUntouched(host);
  });
});
