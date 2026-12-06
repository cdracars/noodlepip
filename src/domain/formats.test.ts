import assert from "node:assert/strict";
import { test } from "node:test";
import { emptyLibrary } from "./library.ts";
import { buildFeed } from "./feed.ts";
import { recordExposure } from "./discovery.ts";
import { ideaIds } from "./catalog.ts";
import { videos } from "./videos.ts";

test("Watch discovery contains only the five video-backed learning ideas", () => {
  const library = emptyLibrary();
  const before = structuredClone(library);
  const entries = buildFeed(library, { format: "watch" });
  assert.deepEqual(entries.map((entry) => entry.idea.id).sort(), [
    "discovery-a-seasons-steady-axis",
    "discovery-a-water-pumping",
    "discovery-darwin-natural-selection",
    "discovery-nasa-webb-redshift",
    "discovery-w3c-perceivable",
  ]);
  assert.ok(entries.every((entry) => entry.presentation === "watch"));
  assert.deepEqual(library, before);
});

test("every pilot video opens a real idea and supplies an honest text alternative", () => {
  assert.equal(videos.length, 8);
  assert.equal(new Set(videos.map((video) => video.id)).size, 8);
  for (const video of videos) {
    assert.ok(ideaIds.has(video.ideaId));
    assert.equal(new URL(video.sourceUrl).protocol, "https:");
    assert.ok(
      video.transcript.length > 0 &&
        video.transcript.every((cue) => cue.text.trim()),
    );
    if (video.kind === "original") {
      assert.ok(video.asset);
      assert.equal(video.transcriptKind, "transcript");
      assert.equal(video.transcript[0].start, 0);
      assert.equal(video.transcript.at(-1)?.end, 20);
    } else {
      assert.match(video.youtubeId ?? "", /^[A-Za-z0-9_-]{11}$/);
      assert.equal(video.transcriptKind, "viewing-guide");
      assert.equal(video.durationSeconds, undefined);
    }
  }
});

test("exposure and reranking retain a mixed card's presentation for resume", () => {
  const library = emptyLibrary();
  const rich = buildFeed(library).filter(
    (entry) => entry.presentation !== "read",
  );
  assert.ok(rich.some((entry) => entry.presentation === "watch"));
  assert.ok(rich.some((entry) => entry.presentation === "try"));
  for (const entry of rich) {
    const reopened = buildFeed(recordExposure(library, entry.idea.id)).find(
      (item) => item.idea.id === entry.idea.id,
    );
    assert.equal(reopened?.presentation, entry.presentation);
  }
});

test("Try discovery offers activities without changing progress and can be exhausted", () => {
  const library = emptyLibrary();
  const entries = buildFeed(library, { format: "try" });
  assert.deepEqual(entries.map((entry) => entry.idea.id).sort(), [
    "discovery-a-seasons-distance",
    "discovery-a-tides-spring-neap",
    "discovery-darwin-natural-selection",
    "discovery-nasa-webb-redshift",
    "discovery-w3c-perceivable",
  ]);
  assert.ok(entries.every((entry) => entry.presentation === "try"));
  assert.deepEqual(library.readIds, []);
  library.discovery.dismissedIds = entries.map((entry) => entry.idea.id);
  assert.deepEqual(buildFeed(library, { format: "try" }), []);
});

test("a mixed first session offers reading, video and an activity without overriding interests", () => {
  const library = emptyLibrary();
  const first = buildFeed(library).slice(0, 5);
  assert.deepEqual(
    [...new Set(first.map((entry) => entry.presentation))].sort(),
    ["read", "try", "watch"],
  );
  library.discovery.interests = ["Learning"];
  assert.ok(
    buildFeed(library)
      .slice(0, 5)
      .every((entry) => entry.idea.topic === "Learning"),
  );
});
