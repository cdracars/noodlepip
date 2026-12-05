import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import {
  appendFile,
  cp,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { checks } from "./checks.ts";
import { ideaTopics, ideas, starterIdeas } from "./catalog.ts";
import {
  parseCompatibleContentPack,
  parseContentPackPayload,
} from "./content-pack-payload.ts";
import {
  parseContentPackManifest,
  validateContentPackManifest,
} from "./content-pack-types.ts";
import { validateContentPack } from "./content-pack-validation.ts";
import { parsePackFile } from "./pack-file.ts";
import { verifyPackPayload } from "./pack-integrity.ts";
import { stories } from "./stories.ts";

const generator = resolve("scripts/build-starter-pack.mjs");
const packageVersion: string = JSON.parse(
  await readFile(resolve("package.json"), "utf8"),
).version;

function build(outDir: string, flags: readonly string[] = []) {
  const run = spawnSync(process.execPath, [generator, ...flags, "--out", outDir], {
    encoding: "utf8",
  });
  assert.equal(run.status, 0, run.stderr);
  return run;
}

async function withBuild<T>(
  action: (outDir: string) => Promise<T>,
  flags: readonly string[] = [],
): Promise<T> {
  const outDir = await mkdtemp(join(tmpdir(), "starter-pack-"));
  try {
    build(outDir, flags);
    return await action(outDir);
  } finally {
    await rm(outDir, { recursive: true, force: true });
  }
}

/** Decoded output as written, beside the same values through the public parsers. */
async function readOutput(outDir: string) {
  const payloadBytes = await readFile(join(outDir, "payload.json"));
  const raw: { readonly manifest: unknown; readonly payload: unknown } = {
    manifest: JSON.parse(await readFile(join(outDir, "manifest.json"), "utf8")),
    payload: JSON.parse(payloadBytes.toString("utf8")),
  };
  return {
    manifest: parseContentPackManifest(raw.manifest),
    payload: parseContentPackPayload(raw.payload),
    raw,
    payloadBytes,
  };
}

test("CLI packages every bundled card, story and check into a valid manifest and payload", async () => {
  await withBuild(async (outDir) => {
    const { manifest, payload, raw } = await readOutput(outDir);
    assert.deepEqual(validateContentPackManifest(raw.manifest), []);
    assert.deepEqual(payload.cards, ideas);
    assert.deepEqual(payload.stories, stories);
    assert.deepEqual(payload.checks, checks);
    assert.equal(manifest.cardCount, ideas.length);
    assert.equal(payload.cards.length, ideas.length);
    assert.equal(payload.stories.length, stories.length);
    assert.equal(payload.checks.length, checks.length);
  });
});

test("originals-only mode exports the 36 first-party reads in an importable local pack", async () => {
  await withBuild(async (outDir) => {
    const rawPack = await readFile(
      join(outDir, "noodlepip-originals.json"),
      "utf8",
    );
    const { manifest, payload, payloadBytes } = await readOutput(outDir);
    const localPack = await parsePackFile(rawPack, packageVersion, async (bytes) =>
      createHash("sha256").update(bytes).digest("hex"),
    );
    assert.equal(manifest.packId, "noodlepip-originals");
    assert.equal(manifest.cardCount, 36);
    assert.deepEqual(payload.cards, starterIdeas);
    assert.deepEqual(
      payload.stories,
      stories.filter((story) => story.kind === "original"),
    );
    assert.equal(payload.stories.length, 6);
    assert.deepEqual(payload.checks, []);
    assert.deepEqual(payload.media, []);
    assert.deepEqual(localPack.manifest, manifest);
    assert.deepEqual(localPack.payload, payload);
    assert.equal(localPack.payloadText, payloadBytes.toString("utf8"));
    assert.equal(localPack.revisions.length, 42);
    assert.deepEqual(localPack.tombstones, []);
    assert.deepEqual(
      await readFile(join(outDir, "LICENSE")),
      await readFile(resolve("LICENSE")),
    );
  }, ["--originals-only"]);
});

test("manifest size and SHA-256 describe the exact payload bytes and pass pack integrity", async () => {
  await withBuild(async (outDir) => {
    const { manifest, payloadBytes } = await readOutput(outDir);
    const sha256 = createHash("sha256").update(payloadBytes).digest("hex");
    assert.equal(manifest.sizeBytes, payloadBytes.length);
    assert.equal(manifest.sha256, sha256);
    assert.deepEqual(
      verifyPackPayload(manifest, { sizeBytes: payloadBytes.length, sha256 }),
      { ok: true },
    );
    assert.deepEqual(
      verifyPackPayload(manifest, {
        sizeBytes: payloadBytes.length,
        sha256: "0".repeat(64),
      }),
      { ok: false, reason: "hash-mismatch" },
    );
  });
});

test("the exact hashed bytes are a formatVersion 1 payload this app version accepts", async () => {
  await withBuild(async (outDir) => {
    const { manifest, payload, payloadBytes, raw } = await readOutput(outDir);
    assert.equal(payload.formatVersion, 1);
    assert.equal(
      manifest.sha256,
      createHash("sha256").update(payloadBytes).digest("hex"),
    );
    assert.deepEqual(
      parseCompatibleContentPack(raw.manifest, raw.payload, packageVersion),
      raw,
    );
  });
});

test("independent builds produce byte-identical payload and manifest files", async () => {
  const first = await mkdtemp(join(tmpdir(), "starter-pack-a-"));
  const second = await mkdtemp(join(tmpdir(), "starter-pack-b-"));
  try {
    build(first);
    build(second);
    for (const name of ["payload.json", "manifest.json"]) {
      assert.deepEqual(
        await readFile(join(first, name)),
        await readFile(join(second, name)),
        name,
      );
    }
  } finally {
    await rm(first, { recursive: true, force: true });
    await rm(second, { recursive: true, force: true });
  }
});

test("payload references are closed: every check, story and card link resolves", async () => {
  await withBuild(async (outDir) => {
    const { payload } = await readOutput(outDir);
    assert.deepEqual(
      validateContentPack({
        cards: payload.cards,
        stories: payload.stories,
        checks: payload.checks,
      }),
      [],
    );
  });
});

test("payload is text-only and every bundled record keeps its declared text fields", async () => {
  await withBuild(async (outDir) => {
    const { payload } = await readOutput(outDir);
    assert.deepEqual(payload.media, []);
    for (const card of payload.cards) {
      for (const field of [card.id, card.title, card.body, card.prompt]) {
        assert.ok(
          typeof field === "string" && field.trim().length > 0,
          card.id,
        );
      }
      assert.ok(ideaTopics.includes(card.topic), card.id);
    }
    for (const story of payload.stories) {
      for (const field of [
        story.id,
        story.title,
        story.subtitle,
        story.author,
        story.sourceUrl,
        story.summary,
      ]) {
        assert.ok(
          typeof field === "string" && field.trim().length > 0,
          story.id,
        );
      }
    }
    for (const check of payload.checks) {
      assert.ok(
        check.options.some((option) => option.id === check.correctOptionId),
        check.id,
      );
      for (const field of [
        check.takeaway,
        check.prompt,
        check.explanation,
        check.sourceLabel,
      ]) {
        assert.ok(
          typeof field === "string" && field.trim().length > 0,
          check.id,
        );
      }
    }
  });
});

test("manifest declares the current app version as its minimum and the derived card count", async () => {
  await withBuild(async (outDir) => {
    const { manifest } = await readOutput(outDir);
    assert.equal(manifest.minAppVersion, packageVersion);
    assert.equal(manifest.cardCount, ideas.length);
    assert.equal(manifest.license, "MIT");
    assert.equal(manifest.packId, "noodlepip-starter");
    assert.equal(manifest.language, "en");
  });
});

test("CLI rejects unexpected arguments with usage and writes nothing", () => {
  const run = spawnSync(process.execPath, [generator, "--bogus"], {
    encoding: "utf8",
  });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /Usage: node scripts\/build-starter-pack\.mjs/);
});

/** A disposable copy of the generator and its sources, so defects can be injected
 * without adding a test-only input to the CLI or touching the real tree.
 */
async function withProjectCopy(
  action: (project: {
    readonly root: string;
    readonly run: (outDir: string) => ReturnType<typeof spawnSync>;
  }) => Promise<void>,
): Promise<void> {
  const root = await mkdtemp(join(tmpdir(), "starter-pack-project-"));
  try {
    for (const path of [
      "package.json",
      "scripts/build-starter-pack.mjs",
      "src/domain",
    ]) {
      await cp(resolve(path), join(root, path), {
        recursive: true,
        filter: (source) => !source.endsWith(".test.ts"),
      });
    }
    await action({
      root,
      run: (outDir) =>
        spawnSync(
          process.execPath,
          [join(root, "scripts/build-starter-pack.mjs"), "--out", outDir],
          { encoding: "utf8" },
        ),
    });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

const defects: readonly {
  readonly name: string;
  readonly expected: RegExp;
  readonly inject: (root: string) => Promise<void>;
}[] = [
  {
    name: "an app version that is not SemVer",
    expected: /ContentPackValidationError[\s\S]*minAppVersion/,
    inject: (root) =>
      writeFile(join(root, "package.json"), '{ "version": "next" }\n'),
  },
  {
    name: "a card title over the format limit",
    expected: /ContentPackPayloadError[\s\S]*cards\[0\]\.title/,
    inject: (root) =>
      appendFile(
        join(root, "src/domain/catalog.ts"),
        '\nObject.assign(ideas[0], { title: "t".repeat(121) });\n',
      ),
  },
  {
    name: "a story linking to a missing card",
    expected: /ContentPackPayloadError[\s\S]*stories\[0\]\.ideaIds\[0\]/,
    // Appended after the checks that read story links have been authored.
    inject: (root) =>
      appendFile(
        join(root, "src/domain/checks.ts"),
        '\nObject.assign(stories[0], { ideaIds: ["missing-card"] });\n',
      ),
  },
];

test("an unmodified project copy builds the same bytes as the repository", async () => {
  await withBuild(async (expected) => {
    await withProjectCopy(async ({ root, run }) => {
      const outDir = join(root, "output");
      const result = run(outDir);
      assert.equal(result.status, 0, String(result.stderr));
      for (const name of ["payload.json", "manifest.json"]) {
        assert.deepEqual(
          await readFile(join(outDir, name)),
          await readFile(join(expected, name)),
        );
      }
    });
  });
});

for (const { name, expected, inject } of defects) {
  test(`CLI refuses ${name} before creating or overwriting any output`, async () => {
    await withProjectCopy(async ({ root, run }) => {
      await inject(root);

      const absent = join(root, "absent-output");
      const first = run(absent);
      assert.equal(first.status, 1, String(first.stderr));
      assert.match(String(first.stderr), expected);
      assert.equal(existsSync(absent), false);

      const existing = join(root, "existing-output");
      await mkdir(existing);
      await writeFile(join(existing, "payload.json"), "previous payload");
      await writeFile(join(existing, "manifest.json"), "previous manifest");
      assert.equal(run(existing).status, 1);
      assert.deepEqual((await readdir(existing)).sort(), [
        "manifest.json",
        "payload.json",
      ]);
      assert.equal(
        await readFile(join(existing, "payload.json"), "utf8"),
        "previous payload",
      );
      assert.equal(
        await readFile(join(existing, "manifest.json"), "utf8"),
        "previous manifest",
      );
    });
  });
}

test("CLI refuses a blank output directory without writing into its working directory", async () => {
  await withProjectCopy(async ({ root }) => {
    const before = (await readdir(root)).sort();
    for (const outDir of ["", "   "]) {
      const result = spawnSync(
        process.execPath,
        [join(root, "scripts/build-starter-pack.mjs"), "--out", outDir],
        { cwd: root, encoding: "utf8" },
      );
      assert.equal(result.status, 1, String(result.stderr));
      assert.match(String(result.stderr), /Usage:/);
      assert.deepEqual((await readdir(root)).sort(), before);
    }
  });
});
