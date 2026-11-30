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
import { verifyPackBlob } from "../platform/pack-integrity.web.ts";
import type { ContentPackManifest } from "./content-pack-types.ts";
import {
  stagePackDownload,
  type PackDownloadIO,
  type PackDownloadProgress,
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
