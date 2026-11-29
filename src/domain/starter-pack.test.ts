import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { checks, type ComprehensionCheck } from "./checks.ts";
import { ideaTopics, ideas, type Idea } from "./catalog.ts";
import {
  validateContentPackManifest,
  type ContentPackManifest,
} from "./content-pack-types.ts";
import { validateContentPack } from "./content-pack-validation.ts";
import { verifyPackPayload } from "./pack-integrity.ts";
import { stories, type Story } from "./stories.ts";

const generator = resolve("scripts/build-starter-pack.mjs");
const packageVersion: string = JSON.parse(
  await readFile(resolve("package.json"), "utf8"),
).version;

interface StarterPayload {
  readonly cards: readonly Idea[];
  readonly stories: readonly Story[];
  readonly checks: readonly ComprehensionCheck[];
  readonly media: readonly unknown[];
}

function build(outDir: string) {
  const run = spawnSync(process.execPath, [generator, "--out", outDir], {
    encoding: "utf8",
  });
  assert.equal(run.status, 0, run.stderr);
  return run;
}

async function withBuild<T>(
  action: (outDir: string) => Promise<T>,
): Promise<T> {
  const outDir = await mkdtemp(join(tmpdir(), "starter-pack-"));
  try {
    build(outDir);
    return await action(outDir);
  } finally {
    await rm(outDir, { recursive: true, force: true });
  }
}

async function readOutput(outDir: string) {
  const payloadBytes = await readFile(join(outDir, "payload.json"));
  const manifest: ContentPackManifest = JSON.parse(
    await readFile(join(outDir, "manifest.json"), "utf8"),
  );
  const payload: StarterPayload = JSON.parse(payloadBytes.toString("utf8"));
  return { manifest, payload, payloadBytes };
}

test("CLI packages every bundled card, story and check into a valid manifest and payload", async () => {
  await withBuild(async (outDir) => {
    const { manifest, payload } = await readOutput(outDir);
    assert.deepEqual(validateContentPackManifest(manifest), []);
    assert.deepEqual(payload.cards, ideas);
    assert.deepEqual(payload.stories, stories);
    assert.deepEqual(payload.checks, checks);
    assert.equal(manifest.cardCount, ideas.length);
    assert.equal(payload.cards.length, ideas.length);
    assert.equal(payload.stories.length, stories.length);
    assert.equal(payload.checks.length, checks.length);
  });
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
  });
});

test("CLI rejects unexpected arguments with usage and writes nothing", () => {
  const run = spawnSync(process.execPath, [generator, "--bogus"], {
    encoding: "utf8",
  });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /Usage: node scripts\/build-starter-pack\.mjs/);
});
