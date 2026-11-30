import assert from "node:assert/strict";
import { test } from "node:test";
import { emptyLibrary, parseLibrary } from "./library.ts";
import { parseDiscovery, setStoryPosition } from "./discovery.ts";
import { createHash } from "node:crypto";
import { openDynamicCatalog } from "./dynamic-catalog.ts";
import { parsePackFile } from "./pack-file.ts";
import {
  rememberStoryReferences,
  saveStoryToPocket,
  sourceProgress,
} from "./source-progress.ts";
import { raw, cardId } from "../../tests/fixtures/local-content-pack.ts";

test("schema 11 preserves canonical same-pack external reading positions only", () => {
  const discovery = emptyLibrary().discovery;
  const card = "pack:reading-test:card:one";
  const story = "pack:reading-test:story:source";
  const known = new Set([card]);
  const value = {
    ...discovery,
    storyPositions: { [story]: card },
    storyPositionUpdatedAt: { [story]: 42 },
  };
  assert.equal(parseDiscovery(value, known, 11).storyPositions[story], card);
  assert.throws(() => parseDiscovery(value, known, 10));
  assert.throws(() =>
    parseDiscovery(
      { ...value, storyPositions: { "pack:other:story:source": card } },
      known,
      11,
    ),
  );
  assert.throws(() =>
    parseDiscovery(
      { ...value, storyPositions: { "pack:reading-test:card:source": card } },
      known,
      11,
    ),
  );
  assert.throws(() => parseDiscovery(value, new Set(), 11));
});

test("live story saving and positions retain portable refs without inventing learning or availability", async () => {
  const hash = async (bytes: Uint8Array) =>
    createHash("sha256").update(bytes).digest("hex");
  const file = await parsePackFile(raw, "0.25.0", hash);
  const catalog = await openDynamicCatalog(
    { packs: [file], history: [], retainedIndex: [] },
    hash,
  );
  const story = catalog.storyForIdea(cardId)!;
  const initial = emptyLibrary();
  const versions = [
    {
      packId: file.manifest.packId,
      version: file.manifest.version,
      digest: file.releaseDigest,
    },
  ];
  assert.equal(
    rememberStoryReferences(initial, story, catalog, versions, []),
    initial,
  );
  const prepared = rememberStoryReferences(initial, story, catalog, versions);
  const saved = saveStoryToPocket(prepared, story, catalog);
  const positioned = setStoryPosition(saved, story.id, cardId, 123, catalog);
  const reopened = parseLibrary(JSON.stringify(positioned));
  assert.equal(reopened.discovery.storyPositions[story.id], cardId);
  assert.deepEqual(sourceProgress(story, reopened, catalog), {
    total: 1,
    learned: 0,
    saved: 1,
    resumeIdeaId: cardId,
  });
  assert.deepEqual(reopened.reviews, []);
  assert.deepEqual(reopened.learningEvents, []);
  assert.deepEqual(initial.externalCards, []);
  assert.equal(saveStoryToPocket(positioned, story, catalog), positioned);
  const absent = await openDynamicCatalog(
    { packs: [], history: [], retainedIndex: [] },
    hash,
  );
  assert.equal(sourceProgress(story, reopened, absent).resumeIdeaId, null);
  assert.throws(() =>
    rememberStoryReferences(reopened, story, absent, versions),
  );
  assert.throws(() => rememberStoryReferences(initial, story, catalog, []));
  assert.throws(() => saveStoryToPocket(reopened, story, absent));
  assert.throws(() =>
    setStoryPosition(reopened, story.id, cardId, 124, absent),
  );
  assert.throws(() =>
    setStoryPosition(reopened, story.id, "close-the-page", 124, catalog),
  );
});
