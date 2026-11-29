import assert from "node:assert/strict";
import test from "node:test";
import { ideas } from "./catalog.ts";
import { stories } from "./stories.ts";
import { videos, validateVideoRecords } from "./videos.ts";

const ids = new Set(ideas.map((idea) => idea.id));
test("bundled video references resolve and dangling ideas identify the lesson", () => {
  assert.deepEqual(validateVideoRecords(videos, ids, stories), []);
  assert.deepEqual(
    validateVideoRecords([{ ...videos[0], ideaId: "missing" }], ids, stories),
    [{ id: "video-selection", code: "unknown-idea" }],
  );
});

test("original assets and publisher guides have explicit safe metadata", () => {
  const source = videos.find((item) => item.kind === "source")!;
  assert.deepEqual(
    validateVideoRecords([{ ...videos[0], asset: undefined }], ids, stories),
    [{ id: "video-selection", code: "missing-original-asset" }],
  );
  assert.deepEqual(
    validateVideoRecords([{ ...source, youtubeId: undefined }], ids, stories),
    [{ id: source.id, code: "invalid-publisher-video" }],
  );
  assert.deepEqual(
    validateVideoRecords(
      [{ ...source, transcriptKind: "transcript" }],
      ids,
      stories,
    ),
    [{ id: source.id, code: "unverified-transcript" }],
  );
});

test("publisher playback identity must match its recorded citation URL", () => {
  const source = videos.find((item) => item.kind === "source")!;
  assert.deepEqual(
    validateVideoRecords(
      [{ ...source, youtubeId: "AAAAAAAAAAA" }],
      ids,
      stories,
    ),
    [{ id: source.id, code: "publisher-url-mismatch" }],
  );
});
