import assert from "node:assert/strict";
import test from "node:test";
import {
  createWebPackDownloader,
  type WebPackTransport,
} from "./pack-downloader.web.ts";

// Standard abc vector; xyz was independently checked with sha256sum.
const abcSha256 =
  "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";
const xyzSha256 =
  "3608bca1e44ea6c4d268eb6db02260269892c0b42b86bbf1e77a6fa16c3c9282";
const origin = "https://packs.example";
const url = `${origin}/starter.bin`;

function manifest(overrides: Record<string, unknown> = {}): unknown {
  return {
    packId: "starter-pack",
    version: "1.0.0",
    title: "Starter pack",
    description: "Download fixture",
    sizeBytes: 3,
    sha256: abcSha256,
    license: "MIT",
    cardCount: 1,
    minAppVersion: "0.18.0",
    ...overrides,
  };
}

const bytes = (text: string) => new TextEncoder().encode(text);

/** A body whose chunks are pulled one at a time, so each read waits for the sink. */
function bodyOf(...chunks: Uint8Array[]): ReadableStream<Uint8Array> {
  const pending = [...chunks];
  return new ReadableStream<Uint8Array>(
    {
      pull(controller) {
        const next = pending.shift();
        if (next) controller.enqueue(next);
        else controller.close();
      },
    },
    { highWaterMark: 0 },
  );
}

/** The external transport: records each call and answers with the given response. */
function fakeTransport(
  respond: (requested: string, init: RequestInit) => Response,
) {
  const calls: { url: string; init: RequestInit }[] = [];
  const transport: WebPackTransport = async (requested, init) => {
    calls.push({ url: requested, init });
    return respond(requested, init);
  };
  return { transport, calls };
}

const refusedWith = (reason: string) => ({
  ok: false,
  reason,
  cleanup: { state: "not-needed" },
});

test("a verified download is one Blob of the exact bytes, requested once with only the fixed hints", async () => {
  const seen = fakeTransport(
    () => new Response(bodyOf(bytes("a"), bytes("bc")), { status: 200 }),
  );
  const download = createWebPackDownloader({
    approvedOrigins: [origin],
    fetch: seen.transport,
  });

  const outcome = await download({ manifest: manifest(), url });

  assert.equal(outcome.ok, true);
  if (!outcome.ok) return;
  assert.ok(outcome.staged instanceof Blob);
  assert.equal(outcome.staged.size, 3);
  assert.equal(await outcome.staged.text(), "abc");
  assert.equal(outcome.manifest.packId, "starter-pack");

  assert.equal(seen.calls.length, 1);
  const [call] = seen.calls;
  assert.equal(call.url, url);
  assert.deepEqual(Object.keys(call.init).sort(), [
    "cache",
    "credentials",
    "method",
    "redirect",
    "signal",
  ]);
  assert.equal(call.init.method, "GET");
  assert.equal(call.init.cache, "no-store");
  assert.equal(call.init.credentials, "omit");
  assert.equal(call.init.redirect, "error");
  assert.ok(call.init.signal instanceof AbortSignal);
  assert.equal(call.init.signal.aborted, false);

  // Discard releases this attempt's references only: the caller's Blob still reads.
  await outcome.discard();
  assert.equal(await outcome.staged.text(), "abc");
});

test("approved origins are fixed when the downloader is created, and an empty list denies all", async () => {
  const origins = [origin];
  const seen = fakeTransport(
    () => new Response(bodyOf(bytes("abc")), { status: 200 }),
  );
  const download = createWebPackDownloader({
    approvedOrigins: origins,
    fetch: seen.transport,
  });

  // Editing the app's array after creation cannot widen the snapshot.
  origins.push("https://other.example");
  assert.deepEqual(
    await download({
      manifest: manifest(),
      url: "https://other.example/x.bin",
    }),
    refusedWith("url-not-approved"),
  );

  // A per-request field cannot carry an origin list either.
  const hostile = {
    manifest: manifest(),
    url: "https://other.example/x.bin",
    approvedOrigins: ["https://other.example"],
  };
  assert.deepEqual(await download(hostile), refusedWith("url-not-approved"));
  assert.equal(seen.calls.length, 0);

  const none = createWebPackDownloader({
    approvedOrigins: [],
    fetch: seen.transport,
  });
  assert.deepEqual(
    await none({ manifest: manifest(), url }),
    refusedWith("url-not-approved"),
  );
  assert.equal(seen.calls.length, 0);

  // The origin that was approved at creation still downloads.
  const approved = await download({ manifest: manifest(), url });
  assert.equal(approved.ok, true);
  assert.equal(seen.calls.length, 1);
});

test("a manifest over the 8 MiB cap is refused before any request", async () => {
  const seen = fakeTransport(() => {
    throw new Error("the transport must not be called");
  });
  const download = createWebPackDownloader({
    approvedOrigins: [origin],
    fetch: seen.transport,
  });

  const outcome = await download({
    manifest: manifest({ sizeBytes: 8 * 1024 * 1024 + 1 }),
    url,
  });

  assert.deepEqual(outcome, refusedWith("input-over-cap"));
  assert.equal(seen.calls.length, 0);
});

test("bytes with the wrong SHA-256 are a hash mismatch: no Blob is returned and the request is aborted", async () => {
  const seen = fakeTransport(
    () => new Response(bodyOf(bytes("abd")), { status: 200 }),
  );
  const download = createWebPackDownloader({
    approvedOrigins: [origin],
    fetch: seen.transport,
  });

  const outcome = await download({ manifest: manifest(), url });

  assert.deepEqual(outcome, {
    ok: false,
    reason: "hash-mismatch",
    cleanup: { state: "removed" },
  });
  assert.equal(seen.calls[0].init.signal?.aborted, true);
});

test("a body that fails part way, or ends early, is discarded with no Blob returned", async () => {
  const failing = fakeTransport(() => {
    const broken = new ReadableStream<Uint8Array>(
      {
        start(controller) {
          controller.enqueue(bytes("a"));
          controller.error(new Error("connection reset"));
        },
      },
      { highWaterMark: 0 },
    );
    return new Response(broken, { status: 200 });
  });
  const failed = await createWebPackDownloader({
    approvedOrigins: [origin],
    fetch: failing.transport,
  })({ manifest: manifest(), url });
  assert.deepEqual(failed, {
    ok: false,
    reason: "transfer-failed",
    cleanup: { state: "removed" },
  });
  assert.equal(failing.calls[0].init.signal?.aborted, true);

  const early = fakeTransport(
    () => new Response(bodyOf(bytes("ab")), { status: 200 }),
  );
  const short = await createWebPackDownloader({
    approvedOrigins: [origin],
    fetch: early.transport,
  })({ manifest: manifest(), url });
  assert.deepEqual(short, {
    ok: false,
    reason: "size-mismatch",
    cleanup: { state: "removed" },
  });
});

test("a chunk the sink already took can be mutated or transferred without changing the sealed bytes", async () => {
  const first = new Uint8Array([0x61, 0x62]); // "ab"
  const second = new Uint8Array([0x63]); // "c"
  let pulls = 0;
  const body = new ReadableStream<Uint8Array>(
    {
      pull(controller) {
        pulls += 1;
        if (pulls === 1) controller.enqueue(first);
        else if (pulls === 2) {
          // The first chunk has been written by now: change it, then detach it.
          first[0] = 0x78;
          first[1] = 0x79;
          structuredClone(first, { transfer: [first.buffer] });
          controller.enqueue(second);
        } else controller.close();
      },
    },
    { highWaterMark: 0 },
  );
  const seen = fakeTransport(() => new Response(body, { status: 200 }));

  const outcome = await createWebPackDownloader({
    approvedOrigins: [origin],
    fetch: seen.transport,
  })({ manifest: manifest(), url });

  assert.equal(outcome.ok, true);
  if (!outcome.ok) return;
  assert.equal(await outcome.staged.text(), "abc");
});

test("cancelling mid-transfer returns nothing, aborts the request and removes the attempt; a pre-aborted request never starts", async () => {
  const controller = new AbortController();
  let pulls = 0;
  const body = new ReadableStream<Uint8Array>(
    {
      pull(streamController) {
        pulls += 1;
        if (pulls === 1) streamController.enqueue(bytes("a"));
        else if (pulls === 2) {
          controller.abort();
          streamController.enqueue(bytes("bc"));
        } else streamController.close();
      },
    },
    { highWaterMark: 0 },
  );
  const seen = fakeTransport(() => new Response(body, { status: 200 }));
  const download = createWebPackDownloader({
    approvedOrigins: [origin],
    fetch: seen.transport,
  });

  const cancelled = await download({
    manifest: manifest(),
    url,
    signal: controller.signal,
  });

  assert.deepEqual(cancelled, {
    ok: false,
    reason: "cancelled",
    cleanup: { state: "removed" },
  });
  assert.equal(seen.calls[0].init.signal?.aborted, true);

  const preAborted = fakeTransport(() => {
    throw new Error("the transport must not be called");
  });
  const aborted = new AbortController();
  aborted.abort();
  assert.deepEqual(
    await createWebPackDownloader({
      approvedOrigins: [origin],
      fetch: preAborted.transport,
    })({ manifest: manifest(), url, signal: aborted.signal }),
    refusedWith("cancelled"),
  );
  assert.equal(preAborted.calls.length, 0);
});

test("two simultaneous downloads keep their own bytes, and discarding one leaves the other's Blob intact", async () => {
  const seen = fakeTransport((requested) => {
    const body =
      requested === `${origin}/a.bin`
        ? bodyOf(bytes("a"), bytes("bc"))
        : bodyOf(bytes("x"), bytes("yz"));
    return new Response(body, { status: 200 });
  });
  const download = createWebPackDownloader({
    approvedOrigins: [origin],
    fetch: seen.transport,
  });
  const [a, b] = await Promise.all([
    download({ manifest: manifest(), url: `${origin}/a.bin` }),
    download({
      manifest: manifest({ sha256: xyzSha256 }),
      url: `${origin}/b.bin`,
    }),
  ]);

  assert.equal(a.ok, true);
  assert.equal(b.ok, true);
  if (!a.ok || !b.ok) return;
  assert.equal(await a.staged.text(), "abc");
  assert.equal(await b.staged.text(), "xyz");

  await a.discard();
  assert.equal(await b.staged.text(), "xyz");
});

test(
  "one failed attempt cannot discard a concurrently written Blob stage",
  { timeout: 5000 },
  async () => {
    const written = Promise.withResolvers<void>();
    const release = Promise.withResolvers<void>();
    let first = true;
    const goodBody = new ReadableStream<Uint8Array>(
      {
        async pull(controller) {
          if (first) {
            first = false;
            controller.enqueue(bytes("a"));
          } else {
            await release.promise;
            controller.enqueue(bytes("bc"));
            controller.close();
          }
        },
      },
      { highWaterMark: 0 },
    );
    const seen = fakeTransport(
      (requested) =>
        new Response(
          requested === `${origin}/good.bin` ? goodBody : bodyOf(bytes("abd")),
          { status: 200 },
        ),
    );
    const download = createWebPackDownloader({
      approvedOrigins: [origin],
      fetch: seen.transport,
    });
    const good = download({
      manifest: manifest(),
      url: `${origin}/good.bin`,
      onProgress: () => written.resolve(),
    });
    await written.promise;
    try {
      const failed = await download({
        manifest: manifest(),
        url: `${origin}/bad.bin`,
      });
      assert.deepEqual(failed, {
        ok: false,
        reason: "hash-mismatch",
        cleanup: { state: "removed" },
      });
    } finally {
      release.resolve();
    }
    const outcome = await good;
    assert.equal(outcome.ok, true);
    if (outcome.ok) {
      assert.equal(await outcome.staged.text(), "abc");
      await outcome.discard();
    }
  },
);

test("the exact 8 MiB byte boundary can be staged and verified", async () => {
  const sizeBytes = 8 * 1024 * 1024;
  // Literal reference for 8 MiB of zero bytes, checked with Python hashlib.
  const sha256 =
    "2daeb1f36095b44b318410b3f4e8b5d989dcc7bb023d1426c492dab0a3053e74";
  const seen = fakeTransport(
    () => new Response(bodyOf(new Uint8Array(sizeBytes))),
  );
  const outcome = await createWebPackDownloader({
    approvedOrigins: [origin],
    fetch: seen.transport,
  })({
    manifest: manifest({ sizeBytes, sha256 }),
    url,
  });
  assert.equal(outcome.ok, true);
  if (outcome.ok) {
    assert.equal(outcome.staged.size, sizeBytes);
    await outcome.discard();
  }
});

test("the managed web factory cancels a real staging transfer and reports cleanup", async () => {
  const { createManagedPackDownloader } =
    await import("./pack-downloader.web.ts");
  let written!: () => void;
  const firstWrite = new Promise<void>((resolve) => {
    written = resolve;
  });
  const fixture = fakeTransport(
    () =>
      new Response(
        new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(bytes("a"));
          },
          pull() {
            return new Promise<void>(() => {});
          },
        }),
      ),
  );
  const manager = createManagedPackDownloader({
    approvedOrigins: [origin],
    fetch: fixture.transport,
  });
  const pending = manager.startDownload({
    manifest: manifest(),
    url,
    onProgress: written,
  });
  await firstWrite;
  const cancelled = await manager.cancelDownload("starter-pack");
  assert.deepEqual(cancelled, {
    state: "cancelled",
    cleanup: { state: "removed" },
  });
  assert.deepEqual(await pending, {
    ok: false,
    reason: "cancelled",
    cleanup: { state: "removed" },
  });
  assert.equal(fixture.calls[0]?.init.signal?.aborted, true);
});
