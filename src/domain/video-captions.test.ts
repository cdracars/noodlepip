import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { releaseAStories } from "./release-a.ts";
import { videos } from "./videos.ts";

import {
  captionRuleViolations,
  assertCaptionTiming,
} from "./video-captions.ts";

/**
 * Legacy cues over MAX_READING_RATE_CPS, measured 2026-11-29. They are listed, not rewritten,
 * and docs/media-provenance.md records them. A stale or missing entry fails the test below.
 */
const legacyReadingRateExceptions: readonly { asset: string; cue: number }[] = [
  { asset: "selection", cue: 4 },
  { asset: "infrared", cue: 2 },
  { asset: "infrared", cue: 4 },
  { asset: "contrast", cue: 3 },
  { asset: "contrast", cue: 4 },
];

const originals = videos.filter((video) => video.kind === "original");
const vttTime = (seconds: number) =>
  `00:00:${String(seconds).padStart(2, "0")}.000`;

test("four original clips have unique asset keys and a twenty-second duration", () => {
  assert.equal(originals.length, 4);
  const assets = originals.map((video) => video.asset);
  assert.equal(new Set(assets).size, 4);
  for (const video of originals) {
    assert.ok(video.asset, `${video.id} has no asset key`);
    assert.equal(video.durationSeconds, 20, video.id);
  }
});

test("original clips violate only the named legacy reading-rate exceptions", () => {
  const found: { asset: string; cue: number }[] = [];
  for (const video of originals) {
    for (const violation of captionRuleViolations(video)) {
      if (violation.code === "reading-rate")
        found.push({ asset: video.asset ?? "", cue: violation.cue });
      else assert.fail(`${video.id} cue ${violation.cue}: ${violation.code}`);
    }
  }
  const key = (item: { asset: string; cue: number }) =>
    `${item.asset}#${item.cue}`;
  assert.deepEqual(
    found.map(key).sort(),
    legacyReadingRateExceptions.map(key).sort(),
  );
});

test("the seasons clip passes every caption rule without an exception", () => {
  const seasons = originals.find((video) => video.asset === "seasons");
  assert.ok(seasons, "seasons clip is missing");
  assert.deepEqual(captionRuleViolations(seasons), []);
});

test("caption rules reject overlap, gaps, out-of-range cues, short cues and fast text", () => {
  const base = { durationSeconds: 10 };
  const cue = (start: number, end: number, text = "Short text.") => ({
    start,
    end,
    text,
  });
  const codes = (transcript: readonly ReturnType<typeof cue>[]) =>
    captionRuleViolations({ ...base, transcript }).map((item) => item.code);
  assert.ok(codes([cue(0, 5), cue(4, 10)]).includes("overlap"));
  assert.ok(codes([cue(0, 4), cue(5, 10)]).includes("gap"));
  assert.ok(codes([cue(0, 5), cue(5, 11)]).includes("out-of-range"));
  assert.ok(codes([cue(0, 1), cue(1, 10)]).includes("too-short"));
  assert.ok(
    codes([cue(0, 5), cue(5, 10, "x".repeat(90))]).includes("reading-rate"),
  );
  assert.ok(codes([cue(0, 5)]).includes("end-mismatch"));
  assert.deepEqual(codes([cue(0, 5), cue(5, 10)]), []);
});

for (const video of originals) {
  test(`${video.asset} VTT text and timing equal its transcript`, async () => {
    const raw = await readFile(
      new URL(`../../assets/lessons/${video.asset}.vtt`, import.meta.url),
      "utf8",
    );
    const blocks = raw.replace(/\r\n/g, "\n").trim().split(/\n\n+/);
    assert.equal(blocks[0], "WEBVTT");
    const cues = blocks.slice(1).map((block) => block.split("\n"));
    assert.equal(cues.length, video.transcript.length, `${video.id} cue count`);
    video.transcript.forEach((expected, index) => {
      const [number, timing, ...text] = cues[index] ?? [];
      assert.equal(number, String(index + 1));
      assert.equal(
        timing,
        `${vttTime(expected.start)} --> ${vttTime(expected.end)}`,
        `${video.id} cue ${index + 1} timing`,
      );
      assert.equal(
        text.join("\n"),
        expected.text,
        `${video.id} cue ${index + 1} text`,
      );
    });
  });
}

test("the seasons clip links to a Release A idea inside its story", () => {
  const seasons = originals.find((video) => video.asset === "seasons");
  const story = releaseAStories.find(
    (item) => item.id === "story-release-a-seasons",
  );
  assert.ok(seasons && story);
  assert.equal(seasons.ideaId, "discovery-a-seasons-steady-axis");
  assert.ok(story.ideaIds.includes(seasons.ideaId));
});

test("generator timing guard rejects a cue past duration before rendering", () => {
  assert.throws(
    () =>
      assertCaptionTiming({
        id: "fixture-video",
        durationSeconds: 2,
        transcript: [{ start: 0, end: 3, text: "Fixture." }],
      }),
    /fixture-video.*out-of-range/,
  );
  assert.doesNotThrow(() =>
    assertCaptionTiming({
      id: "fixture-video",
      durationSeconds: 2,
      transcript: [{ start: 0, end: 2, text: "Fixture." }],
    }),
  );
});
