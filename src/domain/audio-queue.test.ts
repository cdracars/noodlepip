import assert from "node:assert/strict";
import test from "node:test";
import {
  createAudioQueue,
  nextTrack,
  previousTrack,
  jumpToTrack,
  finishTrack,
} from "./audio-queue.ts";

test("an ordered audio queue starts at the selected card without mutating the playlist", () => {
  const ids = ["one", "two", "three"];
  const queue = createAudioQueue(ids, 1);
  assert.deepEqual(queue, {
    ids: ["one", "two", "three"],
    index: 1,
    status: "ready",
    autoAdvance: true,
  });
  assert.notEqual(queue.ids, ids);
});

test("next advances in order and completes at the end without wrapping", () => {
  const first = createAudioQueue(["one", "two"]);
  const second = nextTrack(first);
  assert.equal(second.index, 1);
  assert.equal(first.index, 0);
  const end = nextTrack(second);
  assert.equal(end.status, "completed");
  assert.equal(end.index, 1);
  assert.equal(nextTrack(end), end);
});

test("previous and exact jumps are immutable and reject out-of-range targets", () => {
  const queue = createAudioQueue(["one", "two", "three"], 1);
  assert.equal(previousTrack(queue).index, 0);
  assert.equal(previousTrack(previousTrack(queue)).index, 0);
  assert.equal(jumpToTrack(queue, 2).index, 2);
  assert.equal(queue.index, 1);
  assert.throws(() => jumpToTrack(queue, 3), /card/i);
  assert.throws(() => jumpToTrack(queue, -1), /card/i);
});

test("natural completion respects auto-advance and invalid playlists are rejected", () => {
  const manual = createAudioQueue(["one", "two"], 0, false);
  assert.equal(finishTrack(manual).index, 0);
  assert.equal(finishTrack(manual).status, "paused");
  assert.equal(finishTrack(createAudioQueue(["one", "two"])).index, 1);
  assert.equal(createAudioQueue([]).status, "completed");
  assert.throws(() => createAudioQueue(["one", "one"]), /distinct/i);
  assert.throws(() => createAudioQueue([" "]), /distinct/i);
});

test("the final card completes even when automatic advance is disabled", () => {
  assert.equal(
    finishTrack(createAudioQueue(["last-card"], 0, false)).status,
    "completed",
  );
});
