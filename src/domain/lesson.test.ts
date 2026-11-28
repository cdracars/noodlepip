import assert from "node:assert/strict";
import { test } from "node:test";
import { answerLesson, createLesson, type Lesson } from "./lesson.ts";

// Any write to a frozen input throws, so passing proves the input was left alone.
function frozen(lesson: Lesson): Lesson {
  Object.freeze(lesson.pendingIds);
  Object.freeze(lesson.completedIds);
  Object.freeze(lesson.missedIds);
  return Object.freeze(lesson);
}

test("a new lesson queues every idea in order and starts at the first", () => {
  const ids = ["first", "second", "third"];
  const lesson = createLesson(ids);
  assert.deepEqual(lesson, {
    pendingIds: ["first", "second", "third"],
    completedIds: [],
    missedIds: [],
    currentId: "first",
  });
  assert.notEqual(lesson.pendingIds, ids);
  assert.deepEqual(ids, ["first", "second", "third"]);
});

test("a remembered idea leaves the queue, completes once and advances", () => {
  const lesson = frozen(createLesson(["first", "second"]));
  assert.deepEqual(answerLesson(lesson, "first", true), {
    pendingIds: ["second"],
    completedIds: ["first"],
    missedIds: [],
    currentId: "second",
  });
  assert.deepEqual(lesson, {
    pendingIds: ["first", "second"],
    completedIds: [],
    missedIds: [],
    currentId: "first",
  });
});

test("a missed idea goes to the end of the queue and is recorded, not completed", () => {
  const lesson = frozen(createLesson(["first", "second", "third"]));
  assert.deepEqual(answerLesson(lesson, "first", false), {
    pendingIds: ["second", "third", "first"],
    completedIds: [],
    missedIds: ["first"],
    currentId: "second",
  });
  assert.deepEqual(lesson, {
    pendingIds: ["first", "second", "third"],
    completedIds: [],
    missedIds: [],
    currentId: "first",
  });
});

test("an idea missed twice is recorded once, then completes once and ends the lesson", () => {
  let lesson = createLesson(["first", "second"]);
  lesson = answerLesson(lesson, "first", false);
  lesson = answerLesson(lesson, "second", true);
  // The only pending idea is missed, so it stays current for another try.
  lesson = answerLesson(frozen(lesson), "first", false);
  assert.deepEqual(lesson, {
    pendingIds: ["first"],
    completedIds: ["second"],
    missedIds: ["first"],
    currentId: "first",
  });
  assert.deepEqual(answerLesson(frozen(lesson), "first", true), {
    pendingIds: [],
    completedIds: ["second", "first"],
    missedIds: ["first"],
    currentId: null,
  });
});

test("an answer for any idea but the current one is rejected without changing the lesson", () => {
  const start = frozen(createLesson(["first", "second"]));
  const advanced = frozen(answerLesson(start, "first", true));
  const finished = frozen(answerLesson(advanced, "second", true));
  const rejected: [Lesson, string][] = [
    [start, "second"], // queued, but not current
    [start, "unknown"],
    [advanced, "first"], // repeated or stale submission
    [finished, "second"], // nothing left to answer
  ];
  for (const [lesson, ideaId] of rejected) {
    const before = structuredClone(lesson);
    for (const remembered of [true, false])
      assert.throws(
        () => answerLesson(lesson, ideaId, remembered),
        /not the current lesson idea/,
      );
    assert.deepEqual(lesson, before);
  }
});

test("a lesson refuses duplicate ideas", () => {
  assert.throws(
    () => createLesson(["first", "second", "first"]),
    /lesson ideas must be unique/,
  );
});

test("a lesson holds up to 100 ideas", () => {
  const hundred = Array.from({ length: 100 }, (_, index) => `idea-${index}`);
  assert.equal(createLesson(hundred).pendingIds.length, 100);
  assert.equal(createLesson([]).currentId, null);
  assert.throws(
    () => createLesson([...hundred, "one-too-many"]),
    /at most 100 ideas/,
  );
});

test("a lesson refuses ids that are not non-empty text", () => {
  // Lesson ids can come from unvalidated data, so check past the static type.
  const invalid: unknown[] = ["", "   ", 7, null, undefined];
  for (const id of invalid)
    assert.throws(
      () => createLesson(["first", id] as string[]),
      /needs a non-empty id/,
    );
  assert.throws(
    () => createLesson(new Array<string>(1)),
    /needs a non-empty id/,
  );
});
