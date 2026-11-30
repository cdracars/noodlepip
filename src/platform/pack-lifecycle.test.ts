import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { registerHooks } from "node:module";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { openEditorialArchive } from "../domain/editorial-revisions.ts";

// SDK stand-ins only: real owned Node files, real SHA256, and real lifecycle /
// registry modules. This is not native filesystem, simulator or device proof.
const sdk = {
  root: "",
  infoFailure: "",
  afterWriteFailure: "",
  deleteFailure: false,
  textReads: [] as string[],
};
type PathPart = string | { readonly uri: string };
function pathOf(parts: readonly PathPart[]): string {
  const [first, ...rest] = parts.map((part) =>
    typeof part === "string" ? part : part.uri,
  );
  return join(fileURLToPath(first), ...rest);
}
class Directory {
  readonly uri: string;
  constructor(...parts: PathPart[]) {
    this.uri = pathToFileURL(pathOf(parts)).href.replace(/\/$/, "") + "/";
  }
  get name() {
    return basename(fileURLToPath(this.uri));
  }
  list(): (Directory | File)[] {
    return readdirSync(fileURLToPath(this.uri), { withFileTypes: true }).map(
      (entry) =>
        entry.isDirectory()
          ? new Directory(this, entry.name)
          : new File(this, entry.name),
    );
  }
  info() {
    if (sdk.infoFailure && this.uri.endsWith(sdk.infoFailure))
      throw new Error("Permission unavailable.");
    const path = fileURLToPath(this.uri);
    return { exists: existsSync(path) && statSync(path).isDirectory() };
  }
  create(
    options: {
      intermediates?: boolean;
      idempotent?: boolean;
      overwrite?: boolean;
    } = {},
  ) {
    if (this.info().exists) {
      if (options.idempotent) return;
      throw new Error("Directory exists.");
    }
    mkdirSync(fileURLToPath(this.uri), {
      recursive: options.intermediates ?? false,
    });
  }
  delete() {
    if (sdk.deleteFailure) {
      sdk.deleteFailure = false;
      throw new Error("Delete unavailable.");
    }
    rmSync(fileURLToPath(this.uri), { recursive: true });
  }
}
class File {
  readonly uri: string;
  constructor(...parts: PathPart[]) {
    this.uri = pathToFileURL(pathOf(parts)).href;
  }
  get name() {
    return basename(fileURLToPath(this.uri));
  }
  delete() {
    if (sdk.deleteFailure) {
      sdk.deleteFailure = false;
      throw new Error("Delete unavailable.");
    }
    rmSync(fileURLToPath(this.uri));
  }
  info() {
    if (sdk.infoFailure && this.uri.endsWith(sdk.infoFailure))
      throw new Error("Permission unavailable.");
    const path = fileURLToPath(this.uri);
    return existsSync(path)
      ? { exists: true, size: statSync(path).size }
      : { exists: false };
  }
  create() {
    writeFileSync(fileURLToPath(this.uri), "", { flag: "wx" });
  }
  async write(text: string) {
    writeFileSync(fileURLToPath(this.uri), text, "utf8");
    if (sdk.afterWriteFailure && this.uri.endsWith(sdk.afterWriteFailure)) {
      sdk.afterWriteFailure = "";
      throw new Error("Write persisted, then rejected.");
    }
  }
  async text() {
    sdk.textReads.push(this.uri);
    return readFileSync(fileURLToPath(this.uri), "utf8");
  }
  async digest(algorithm: string) {
    assert.equal(algorithm, "SHA-256");
    return createHash("sha256")
      .update(readFileSync(fileURLToPath(this.uri)))
      .digest("hex");
  }
}
Reflect.set(globalThis, "nativePackLifecycleSdk", {
  Directory,
  File,
  Paths: {
    get document() {
      return new Directory(pathToFileURL(sdk.root).href);
    },
  },
  CryptoDigestAlgorithm: { SHA256: "SHA-256" },
  digest: async (algorithm: string, bytes: Uint8Array) => {
    assert.equal(algorithm, "SHA-256");
    const value = createHash("sha256").update(bytes).digest();
    return value.buffer.slice(
      value.byteOffset,
      value.byteOffset + value.byteLength,
    );
  },
  digestStringAsync: async (algorithm: string, text: string) => {
    assert.equal(algorithm, "SHA-256");
    return createHash("sha256").update(text, "utf8").digest("hex");
  },
});
const replacements = new Map(
  Object.entries({
    "expo-file-system": ["Directory", "File", "Paths"],
    "expo-crypto": ["CryptoDigestAlgorithm", "digest", "digestStringAsync"],
  }).map(([specifier, names]) => [
    specifier,
    `data:text/javascript,${encodeURIComponent(`export const {${names.join(",")}}=globalThis.nativePackLifecycleSdk;`)}`,
  ]),
);
registerHooks({
  resolve(specifier, context, nextResolve) {
    const url = replacements.get(specifier);
    return url ? { url, shortCircuit: true } : nextResolve(specifier, context);
  },
});
const { createPackLifecycle } = await import("./pack-lifecycle.ts");

function pack(packId = "local-example") {
  const payloadText = JSON.stringify({
    formatVersion: 1,
    cards: [
      {
        id: "card-a",
        title: "An original card",
        topic: "Science",
        body: "An original explanation for the test.",
        prompt: "What changed?",
      },
    ],
    stories: [
      {
        id: "story-a",
        title: "An original story",
        subtitle: "One card",
        author: "Fixture author",
        kind: "original",
        sourceUrl: "",
        topic: "Science",
        accent: "#245C4F",
        ideaIds: ["card-a"],
        summary: "An original test story.",
      },
    ],
    checks: [],
    media: [],
  });
  return JSON.stringify({
    format: "noodlepip.content-pack",
    formatVersion: 1,
    manifest: {
      packId,
      version: "1.0.0",
      title: "Local example",
      description: "Original test-owned content.",
      sizeBytes: Buffer.byteLength(payloadText),
      sha256: createHash("sha256").update(payloadText).digest("hex"),
      license: "CC0-1.0",
      cardCount: 1,
      minAppVersion: "0.25.0",
    },
    payloadText,
    language: "en",
    attribution: {
      label: "Original fixture by its test author",
      url: "https://example.org/original",
    },
    revisions: [
      { kind: "card", itemId: "card-a", revision: 1 },
      { kind: "story", itemId: "story-a", revision: 1 },
    ],
    tombstones: [],
  });
}
function updatedPack() {
  const release = JSON.parse(pack());
  const payload = JSON.parse(release.payloadText);
  payload.cards[0].body = "An improved original explanation for the test.";
  release.payloadText = JSON.stringify(payload);
  release.manifest.version = "2.0.0";
  release.manifest.sizeBytes = Buffer.byteLength(release.payloadText);
  release.manifest.sha256 = createHash("sha256")
    .update(release.payloadText)
    .digest("hex");
  release.revisions.find(
    (item: { kind: string }) => item.kind === "card",
  ).revision = 2;
  return JSON.stringify(release);
}
async function withRoot(action: (root: string) => Promise<void>) {
  const root = await mkdtemp(join(tmpdir(), "noodlepip-native-lifecycle-"));
  sdk.root = root;
  sdk.infoFailure = "";
  sdk.afterWriteFailure = "";
  sdk.deleteFailure = false;
  sdk.textReads = [];
  try {
    await action(root);
  } finally {
    assert.equal(dirname(root), resolve(tmpdir()));
    assert.ok(basename(root).startsWith("noodlepip-native-lifecycle-"));
    await rm(root, { recursive: true, force: true });
  }
}
test("native local install places exact payload/release bytes, publishes and reopens without touching private data", async () => {
  await withRoot(async (root) => {
    writeFileSync(join(root, "library.json"), "private library sentinel");
    const lifecycle = createPackLifecycle();
    const inspected = await lifecycle.inspect(pack());
    assert.equal(await lifecycle.install(inspected), "installed");
    const payloadPath = join(
      root,
      "noodlepip-packs/packs/local-example",
      inspected.manifest.sha256,
      "payload",
    );
    const releasePath = join(
      root,
      "noodlepip-packs/packs/local-example/releases",
      `${inspected.releaseDigest}.json`,
    );
    assert.equal(readFileSync(payloadPath, "utf8"), inspected.payloadText);
    assert.equal(
      JSON.parse(readFileSync(releasePath, "utf8")).payloadText,
      inspected.payloadText,
    );
    const reopened = await createPackLifecycle().getSnapshot();
    assert.equal(reopened.packs.length, 1);
    assert.equal(reopened.packs[0].releaseDigest, inspected.releaseDigest);
    assert.equal(
      readFileSync(join(root, "library.json"), "utf8"),
      "private library sentinel",
    );
    assert.equal(await lifecycle.install(inspected), "unchanged");
  });
});

test("removal deletes only the selected pack subtree and retains other packs, staging, private bytes and identity proofs", async () => {
  await withRoot(async (root) => {
    const lifecycle = createPackLifecycle();
    const first = await lifecycle.inspect(pack("pack-first"));
    const second = await lifecycle.inspect(pack("pack-second"));
    await lifecycle.install(first);
    await lifecycle.install(second);
    const staging = join(root, "noodlepip-packs/staging/pack-first/attempt");
    mkdirSync(staging, { recursive: true });
    writeFileSync(join(staging, "payload"), "staged sentinel");
    writeFileSync(join(root, "library.json"), "private sentinel");
    assert.deepEqual(await lifecycle.remove("pack-first"), {
      retainedBytes: false,
    });
    assert.equal(
      existsSync(join(root, "noodlepip-packs/packs/pack-first")),
      false,
    );
    assert.equal(
      readFileSync(
        join(
          root,
          "noodlepip-packs/packs/pack-second",
          second.manifest.sha256,
          "payload",
        ),
        "utf8",
      ),
      second.payloadText,
    );
    assert.equal(
      readFileSync(join(staging, "payload"), "utf8"),
      "staged sentinel",
    );
    assert.equal(
      readFileSync(join(root, "library.json"), "utf8"),
      "private sentinel",
    );
    assert.equal(
      existsSync(join(root, "noodlepip-packs/state/lifecycle-a.json")),
      true,
    );
    const snapshot = await createPackLifecycle().getSnapshot();
    assert.deepEqual(
      snapshot.packs.map((file) => file.manifest.packId),
      ["pack-second"],
    );
    assert.ok(snapshot.versions.some((entry) => entry.packId === "pack-first"));
    assert.ok(
      snapshot.retainedIndex.some(
        (entry) => entry.identity.packId === "pack-first",
      ),
    );
    for (const id of ["../state", "noodlepip-starter", "personal-stolen"])
      await assert.rejects(lifecycle.remove(id));
  });
});

test("confirmed state absence is fresh but an info permission failure cannot become an empty writable state", async () => {
  await withRoot(async (root) => {
    const lifecycle = createPackLifecycle();
    assert.equal((await lifecycle.getSnapshot()).packs.length, 0);
    sdk.infoFailure = "lifecycle-a.json";
    await assert.rejects(lifecycle.getSnapshot(), { code: "invalid-storage" });
    const inspected = await lifecycle.inspect(pack());
    await assert.rejects(lifecycle.install(inspected), {
      code: "invalid-storage",
    });
    assert.equal(existsSync(join(root, "noodlepip-packs")), false);
    sdk.infoFailure = "";
    assert.equal(await lifecycle.install(inspected), "installed");
  });
});

test("oversized native state and release files are rejected before allocating their text", async () => {
  await withRoot(async (root) => {
    const state = join(root, "noodlepip-packs/state");
    mkdirSync(state, { recursive: true });
    writeFileSync(
      join(state, "lifecycle-a.json"),
      " ".repeat(16 * 1024 * 1024 + 1),
    );
    await assert.rejects(createPackLifecycle().getSnapshot(), {
      code: "invalid-storage",
    });
    assert.equal(
      sdk.textReads.some((uri) => uri.endsWith("lifecycle-a.json")),
      false,
    );
  });
  await withRoot(async (root) => {
    const lifecycle = createPackLifecycle();
    const inspected = await lifecycle.inspect(pack());
    await lifecycle.install(inspected);
    const name = `${inspected.releaseDigest}.json`;
    writeFileSync(
      join(root, "noodlepip-packs/packs/local-example/releases", name),
      " ".repeat(20 * 1024 * 1024 + 1),
    );
    sdk.textReads = [];
    await assert.rejects(lifecycle.getSnapshot());
    assert.equal(
      sdk.textReads.some((uri) => uri.endsWith(name)),
      false,
    );
  });
});

test("an existing different payload at a digest path is preserved and never published", async () => {
  await withRoot(async (root) => {
    const lifecycle = createPackLifecycle();
    const inspected = await lifecycle.inspect(pack());
    const directory = join(
      root,
      "noodlepip-packs/packs/local-example",
      inspected.manifest.sha256,
    );
    mkdirSync(directory, { recursive: true });
    const path = join(directory, "payload");
    writeFileSync(path, "different preexisting bytes");
    await assert.rejects(lifecycle.install(inspected));
    assert.equal(readFileSync(path, "utf8"), "different preexisting bytes");
    assert.equal((await lifecycle.getSnapshot()).packs.length, 0);
  });
});

test("a payload or release write that persists before throwing requires explicit cleanup before retry", async () => {
  for (const target of ["payload", "release"]) {
    await withRoot(async (root) => {
      const lifecycle = createPackLifecycle();
      const inspected = await lifecycle.inspect(pack());
      sdk.afterWriteFailure =
        target === "payload" ? "/payload" : `${inspected.releaseDigest}.json`;
      await assert.rejects(lifecycle.install(inspected));
      const payload = join(
        root,
        "noodlepip-packs/packs/local-example",
        inspected.manifest.sha256,
        "payload",
      );
      assert.equal(readFileSync(payload, "utf8"), inspected.payloadText);
      assert.equal((await createPackLifecycle().getSnapshot()).packs.length, 0);
      assert.deepEqual((await lifecycle.getSnapshot()).cleanup, [
        "local-example",
      ]);
      await assert.rejects(lifecycle.install(inspected), {
        code: "cleanup-required",
      });
      assert.deepEqual(await lifecycle.retryCleanup("local-example"), {
        retainedBytes: false,
      });
      assert.equal(await createPackLifecycle().install(inspected), "installed");
      assert.equal(
        (await lifecycle.getSnapshot()).packs[0].releaseDigest,
        inspected.releaseDigest,
      );
    });
  }
});

test("failed subtree deletion retains an explicit cleanup marker and retry removes only that pack", async () => {
  await withRoot(async (root) => {
    const lifecycle = createPackLifecycle();
    const inspected = await lifecycle.inspect(pack());
    await lifecycle.install(inspected);
    sdk.deleteFailure = true;
    assert.deepEqual(await lifecycle.remove("local-example"), {
      retainedBytes: true,
    });
    const owner = join(root, "noodlepip-packs/packs/local-example");
    assert.equal(existsSync(owner), true);
    const pending = await createPackLifecycle().getSnapshot();
    assert.equal(pending.packs.length, 0);
    assert.deepEqual(pending.cleanup, ["local-example"]);
    await assert.rejects(lifecycle.install(inspected));
    assert.deepEqual(
      await createPackLifecycle().retryCleanup("local-example"),
      { retainedBytes: false },
    );
    assert.equal(existsSync(owner), false);
    assert.deepEqual((await lifecycle.getSnapshot()).cleanup, []);
    assert.deepEqual(await lifecycle.retryCleanup("local-example"), {
      retainedBytes: false,
    });
    assert.equal(await lifecycle.install(inspected), "installed");
  });
});

test("factory instances share one complete lifecycle queue without losing either concurrent installation", async () => {
  await withRoot(async () => {
    const first = createPackLifecycle();
    const second = createPackLifecycle();
    const [a, b] = await Promise.all([
      first.inspect(pack("concurrent-a")),
      second.inspect(pack("concurrent-b")),
    ]);
    assert.deepEqual(await Promise.all([first.install(a), second.install(b)]), [
      "installed",
      "installed",
    ]);
    assert.deepEqual(
      (await createPackLifecycle().getSnapshot()).packs.map(
        (file) => file.manifest.packId,
      ),
      ["concurrent-a", "concurrent-b"],
    );
  });
});

test("a confirmed update prunes redundant full files while sealed history still resolves the exact earlier explanation", async () => {
  await withRoot(async (root) => {
    const lifecycle = createPackLifecycle();
    const first = await lifecycle.inspect(pack());
    const next = await lifecycle.inspect(updatedPack());
    await lifecycle.install(first);
    assert.equal(await lifecycle.install(next), "updated");
    const owner = join(root, "noodlepip-packs/packs/local-example");
    assert.equal(existsSync(join(owner, first.manifest.sha256)), false);
    assert.equal(
      existsSync(join(owner, "releases", `${first.releaseDigest}.json`)),
      false,
    );
    assert.equal(
      readFileSync(join(owner, next.manifest.sha256, "payload"), "utf8"),
      next.payloadText,
    );
    assert.equal(
      existsSync(join(owner, "releases", `${next.releaseDigest}.json`)),
      true,
    );
    const snapshot = await createPackLifecycle().getSnapshot();
    const earlier = snapshot.history.find(
      (entry) => entry.identity.kind === "card" && entry.revision === 1,
    );
    assert.ok(earlier);
    const archive = await openEditorialArchive(
      {
        entries: snapshot.history,
        current: [],
        retainedIndex: snapshot.retainedIndex,
      },
      async (bytes) => createHash("sha256").update(bytes).digest("hex"),
    );
    const resolved = archive.lookup({
      identity: earlier.identity,
      revision: earlier.revision,
      digest: earlier.digest,
    });
    assert.equal(resolved.status, "available");
    if (resolved.status === "available")
      assert.equal(
        JSON.parse(resolved.entry.text).card.body,
        "An original explanation for the test.",
      );
    assert.deepEqual(snapshot.cleanup, []);
  });
});

test("failed update pruning retains its marker and retry prunes old files without removing the confirmed current pack", async () => {
  await withRoot(async (root) => {
    const lifecycle = createPackLifecycle();
    const first = await lifecycle.inspect(pack());
    const next = await lifecycle.inspect(updatedPack());
    await lifecycle.install(first);
    sdk.deleteFailure = true;
    assert.equal(await lifecycle.install(next), "updated");
    const owner = join(root, "noodlepip-packs/packs/local-example");
    const pending = await createPackLifecycle().getSnapshot();
    assert.equal(pending.packs[0].releaseDigest, next.releaseDigest);
    assert.deepEqual(pending.cleanup, ["local-example"]);
    assert.equal(
      existsSync(join(owner, first.manifest.sha256, "payload")),
      true,
    );
    assert.equal(
      readFileSync(join(owner, next.manifest.sha256, "payload"), "utf8"),
      next.payloadText,
    );
    const another = await lifecycle.inspect(pack("another-pack"));
    await assert.rejects(lifecycle.install(another), {
      code: "cleanup-required",
    });
    assert.deepEqual(
      await createPackLifecycle().retryCleanup("local-example"),
      { retainedBytes: false },
    );
    assert.equal(existsSync(join(owner, first.manifest.sha256)), false);
    assert.equal(
      existsSync(join(owner, "releases", `${first.releaseDigest}.json`)),
      false,
    );
    assert.equal(
      readFileSync(join(owner, next.manifest.sha256, "payload"), "utf8"),
      next.payloadText,
    );
    assert.equal(
      existsSync(join(owner, "releases", `${next.releaseDigest}.json`)),
      true,
    );
    const complete = await lifecycle.getSnapshot();
    assert.equal(complete.packs[0].releaseDigest, next.releaseDigest);
    assert.deepEqual(complete.cleanup, []);
  });
});

test("unrecognized entries at any pack level are preserved and block pruning before old copies are deleted", async () => {
  for (const level of ["owner", "old-payload", "releases"]) {
    await withRoot(async (root) => {
      const lifecycle = createPackLifecycle();
      const first = await lifecycle.inspect(pack());
      const next = await lifecycle.inspect(updatedPack());
      await lifecycle.install(first);
      const owner = join(root, "noodlepip-packs/packs/local-example");
      const parent =
        level === "owner"
          ? owner
          : join(
              owner,
              level === "old-payload" ? first.manifest.sha256 : "releases",
            );
      const unknown = join(parent, "unrecognized.txt");
      writeFileSync(unknown, "preserve this unknown file");
      assert.equal(await lifecycle.install(next), "updated");
      assert.equal(readFileSync(unknown, "utf8"), "preserve this unknown file");
      assert.equal(
        existsSync(join(owner, first.manifest.sha256, "payload")),
        true,
      );
      assert.deepEqual((await lifecycle.getSnapshot()).cleanup, [
        "local-example",
      ]);
      assert.deepEqual(await lifecycle.retryCleanup("local-example"), {
        retainedBytes: true,
      });
      assert.equal(readFileSync(unknown, "utf8"), "preserve this unknown file");
      // The test author explicitly removes its own sentinel; the app never does.
      rmSync(unknown);
      assert.deepEqual(await lifecycle.retryCleanup("local-example"), {
        retainedBytes: false,
      });
      assert.equal(existsSync(join(owner, first.manifest.sha256)), false);
      assert.equal(
        readFileSync(join(owner, next.manifest.sha256, "payload"), "utf8"),
        next.payloadText,
      );
    });
  }
});
