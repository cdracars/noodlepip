import assert from "node:assert/strict";
import test from "node:test";
import {
  validateMediaProvenance,
  mediaProvenance,
} from "./media-provenance.ts";

import { videos } from "./videos.ts";

const source = "https://www.youtube.com/watch?v=AAAAAAAAAAA";
const fixtureVideo = {
  id: "fixture-video",
  kind: "source" as const,
  sourceUrl: source,
  youtubeId: "AAAAAAAAAAA",
};
const fixtureEvidence = {
  id: "fixture-citation",
  kind: "asset",
  author: "Fixture publisher",
  editorialAuthor: "Fixture editor",
  sourceUrl: source,
  retrievedAt: "2026-11-29",
  license: "Unknown; fixture link only, no redistribution grant",
  attribution: "Fixture publisher",
  changes: "No source bytes copied",
  jurisdictionNote: "Test data only",
};

test("evidence remains bound to each video's citation and actual publisher playback ID", () => {
  const assetPaths = ["selection", "infrared", "contrast", "seasons"].flatMap(
    (key) =>
      ["mp4", "png", "vtt"].map(
        (extension) => `assets/lessons/${key}.${extension}`,
      ),
  );
  const wrongPublisher = videos.map((video) =>
    video.kind === "source" ? { ...video, youtubeId: "AAAAAAAAAAA" } : video,
  );
  assert(
    validateMediaProvenance(
      { videos: wrongPublisher, assetPaths },
      mediaProvenance,
    ).some((issue) => issue.code === "invalid-provenance"),
  );
  const swapped = videos.map((video, index) =>
    index === 0
      ? { ...video, sourceUrl: videos[1].sourceUrl }
      : index === 1
        ? { ...video, sourceUrl: videos[0].sourceUrl }
        : video,
  );
  assert(
    validateMediaProvenance(
      { videos: swapped, assetPaths },
      mediaProvenance,
    ).some((issue) => issue.target === "video:video-selection"),
  );
});

test("a missing video provenance entry fails with that exact video target", () => {
  const issues = validateMediaProvenance(
    { videos: [fixtureVideo], assetPaths: [] },
    [{ target: `source:${source}`, provenance: fixtureEvidence }],
  );
  assert.deepEqual(
    issues.map(({ target, code }) => ({ target, code })),
    [{ target: "video:fixture-video", code: "missing-provenance" }],
  );
});

test("gate reports named invalid fields, duplicate targets and stale records without mutation", () => {
  const inventory = { videos: [fixtureVideo], assetPaths: [] };
  const records = [
    { target: "video:fixture-video", provenance: fixtureEvidence },
    {
      target: `source:${source}`,
      provenance: { ...fixtureEvidence, license: "" },
    },
    { target: "video:fixture-video", provenance: fixtureEvidence },
    { target: "asset:assets/lessons/removed.png", provenance: fixtureEvidence },
  ];
  const before = JSON.stringify({ inventory, records });
  const issues = validateMediaProvenance(inventory, records);
  assert.deepEqual(
    issues.map(({ target, code, field }) => ({ target, code, field })),
    [
      {
        target: `source:${source}`,
        code: "invalid-provenance",
        field: "license",
      },
      {
        target: "video:fixture-video",
        code: "duplicate-provenance",
        field: undefined,
      },
      {
        target: "asset:assets/lessons/removed.png",
        code: "unreferenced-provenance",
        field: undefined,
      },
    ],
  );
  assert.equal(JSON.stringify({ inventory, records }), before);
});

const bundledAssets = [
  "assets/lessons/selection.mp4",
  "assets/lessons/selection.png",
  "assets/lessons/selection.vtt",
  "assets/lessons/infrared.mp4",
  "assets/lessons/infrared.png",
  "assets/lessons/infrared.vtt",
  "assets/lessons/contrast.mp4",
  "assets/lessons/contrast.png",
  "assets/lessons/contrast.vtt",
  "assets/lessons/seasons.mp4",
  "assets/lessons/seasons.png",
  "assets/lessons/seasons.vtt",
];
test("explicit current media evidence covers eight entries, twelve full paths and eight distinct citations", () => {
  const inventory = { videos, assetPaths: bundledAssets };
  const before = JSON.stringify({ inventory, mediaProvenance });
  assert.equal(videos.length, 8);
  assert.equal(new Set(videos.map((video) => video.sourceUrl)).size, 8);
  assert.equal(mediaProvenance.length, 28);
  assert.deepEqual(validateMediaProvenance(inventory, mediaProvenance), []);
  assert.equal(JSON.stringify({ inventory, mediaProvenance }), before);
  const missing = validateMediaProvenance(
    inventory,
    mediaProvenance.filter(
      (entry) => entry.target !== "asset:assets/lessons/infrared.vtt",
    ),
  );
  assert.deepEqual(
    missing.map(({ target, code }) => ({ target, code })),
    [
      {
        target: "asset:assets/lessons/infrared.vtt",
        code: "missing-provenance",
      },
    ],
  );
});

test("an original lesson missing static asset references names each full required path", () => {
  const inventory = {
    videos: [
      {
        ...fixtureVideo,
        kind: "original" as const,
        asset: "selection" as const,
      },
    ],
    assetPaths: [],
  };
  const records = [
    { target: "video:fixture-video", provenance: fixtureEvidence },
    { target: `source:${source}`, provenance: fixtureEvidence },
  ];
  assert.deepEqual(
    validateMediaProvenance(inventory, records).map(({ target, code }) => ({
      target,
      code,
    })),
    [
      {
        target: "asset:assets/lessons/selection.mp4",
        code: "missing-asset-reference",
      },
      {
        target: "asset:assets/lessons/selection.png",
        code: "missing-asset-reference",
      },
      {
        target: "asset:assets/lessons/selection.vtt",
        code: "missing-asset-reference",
      },
    ],
  );
});

test("a citation record cannot cover a different URL by changing only its target label", () => {
  const issues = validateMediaProvenance(
    { videos: [fixtureVideo], assetPaths: [] },
    [
      { target: "video:fixture-video", provenance: fixtureEvidence },
      {
        target: `source:${source}`,
        provenance: {
          ...fixtureEvidence,
          sourceUrl: "https://example.org/different",
        },
      },
    ],
  );
  assert.deepEqual(
    issues.map(({ target, code, field }) => ({ target, code, field })),
    [
      {
        target: `source:${source}`,
        code: "invalid-provenance",
        field: "sourceUrl",
      },
    ],
  );
});
