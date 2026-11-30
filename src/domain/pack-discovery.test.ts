import assert from "node:assert/strict";
import { test } from "node:test";
import { createHash } from "node:crypto";
import { ideas } from "./catalog.ts";
import { emptyLibrary, parseLibrary } from "./library.ts";
import {
  hideDiscoverySource,
  discoverySourceForIdea,
  validDiscoverySourceKey,
} from "./discovery-controls.ts";
import { parseDiscovery } from "./discovery.ts";
import { openDynamicCatalog } from "./dynamic-catalog.ts";
import { parsePackFile } from "./pack-file.ts";
import { buildFeed, sourceKindOnly, firstUnlearnedInSource } from "./feed.ts";
import { searchCatalog } from "./catalog-search.ts";
import { buildLocalPackFixture } from "../../tests/fixtures/local-content-pack.ts";

test("live discovery ranks qualified installed cards and composes base-language search without changing learning", async () => {
  const hash = async (bytes: Uint8Array) =>
    createHash("sha256").update(bytes).digest("hex");
  const en = await parsePackFile(
    buildLocalPackFixture({ packId: "discovery-en", language: "en-US" }),
    "0.25.0",
    hash,
  );
  const es = await parsePackFile(
    buildLocalPackFixture({ packId: "discovery-es", language: "es-ES" }),
    "0.25.0",
    hash,
  );
  const catalog = await openDynamicCatalog(
    { packs: [en, es], history: [], retainedIndex: [] },
    hash,
  );
  const library = emptyLibrary();
  library.readIds = ideas.map((idea) => idea.id);
  const before = JSON.stringify(library);
  const feed = buildFeed(library, { deviceLanguage: "es-MX" }, catalog);
  assert.deepEqual(
    feed.map((entry) => entry.idea.id),
    ["pack:discovery-es:card:one"],
  );
  assert.equal(sourceKindOnly(feed, "original", catalog).length, 1);
  assert.equal(
    firstUnlearnedInSource(library, "pack:discovery-es:story:source", catalog)
      ?.ideaId,
    "pack:discovery-es:card:one",
  );
  const results = searchCatalog(
    library,
    { query: "bridge", language: "es-MX", learning: "unlearned" },
    catalog,
  );
  assert.deepEqual(
    results.ideas.map((match) => match.idea.id),
    ["pack:discovery-es:card:one"],
  );
  assert.equal(results.stories[0]?.story.id, "pack:discovery-es:story:source");
  assert.equal(JSON.stringify(library), before);
  const source = discoverySourceForIdea("pack:discovery-es:card:one", catalog)!;
  assert.equal(source.key, "story:pack:discovery-es:story:source");
  const hidden = hideDiscoverySource(library, source.key, catalog);
  assert.equal(buildFeed(hidden, { deviceLanguage: "es" }, catalog).length, 0);
  assert.deepEqual(
    parseLibrary(JSON.stringify(hidden)).discovery.hiddenSourceKeys,
    [source.key],
  );
  assert.throws(() =>
    parseDiscovery(hidden.discovery, new Set(library.readIds), 10),
  );
  assert.equal(validDiscoverySourceKey(source.key, 11), true);
  assert.equal(
    validDiscoverySourceKey("story:pack:discovery-es:card:one", 11),
    false,
  );
  assert.equal(
    validDiscoverySourceKey("idea:pack:discovery-es:card:one", 11),
    true,
  );
  assert.ok(
    buildFeed(library, { deviceLanguage: "ja-JP" }, catalog).some(
      (entry) => entry.idea.id === "pack:discovery-en:card:one",
    ),
  );
  const absent = await openDynamicCatalog(
    { packs: [], history: [], retainedIndex: [] },
    hash,
  );
  assert.equal(
    buildFeed(library, {}, absent).some((entry) =>
      entry.idea.id.startsWith("pack:"),
    ),
    false,
  );
});
