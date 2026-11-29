import assert from "node:assert/strict";
import test from "node:test";
import { ideas } from "./catalog.ts";
import { emptyLibrary, markRead } from "./library.ts";
import { dueReviews, gradeReview, limitSessionQueue } from "./reviews.ts";

function dueLibrary(count: number) {
  let library = emptyLibrary();
  for (const idea of ideas.slice(0, count))
    library = markRead(library, idea.id);
  return library;
}

test("a session cap offers five ideas in due-date order without changing their schedules", () => {
  const base = dueLibrary(7);
  const dates = [700, 100, 500, 300, 600, 200, 400];
  const library = {
    ...base,
    reviews: base.reviews.map((review, index) => ({
      ...review,
      dueAt: dates[index],
    })),
  };
  const before = JSON.stringify(library);
  const offered = limitSessionQueue(dueReviews(library, 1000), 5, 0);
  assert.deepEqual(
    offered.map((item) => item.ideaId),
    [ideas[1].id, ideas[5].id, ideas[3].id, ideas[6].id, ideas[2].id],
  );
  assert.equal(JSON.stringify(library), before);
});

test("saved assessments consume the cap and a finished cap offers nothing", () => {
  const queue = dueReviews(dueLibrary(7), 1000);
  assert.equal(limitSessionQueue(queue, 5, 3).length, 2);
  assert.equal(limitSessionQueue(queue, 5, 5).length, 0);
  assert.equal(limitSessionQueue(queue, 5, 6).length, 0);
});

test("all due is uncapped however many ideas were saved this session", () => {
  const queue = dueReviews(dueLibrary(7), 1000);
  assert.equal(limitSessionQueue(queue, "all", 0).length, 7);
  assert.equal(limitSessionQueue(queue, "all", 6).length, 7);
});

test("skipped ideas stay due and do not consume the cap", () => {
  const library = dueLibrary(7);
  const skipped = ideas[0].id;
  const queue = dueReviews(library, 1000, undefined, [skipped]);
  const limited = limitSessionQueue(queue, 5, 0).map((item) => item.ideaId);
  assert.equal(limited.length, 5);
  assert.ok(!limited.includes(skipped));
  assert.ok(
    dueReviews(library, 1000).some((item) => item.ideaId === skipped),
    "the skipped idea is still due for the next session",
  );
});

test("capping never changes due dates, attempts or other reviews", () => {
  const library = dueLibrary(7);
  const before = JSON.stringify(library);
  const queue = dueReviews(library, 1000);
  const [first] = limitSessionQueue(queue, 5, 0);
  const graded = gradeReview(library, first.ideaId, "remembered", "", 1000);
  assert.equal(JSON.stringify(library), before);
  for (const review of library.reviews) {
    if (review.ideaId === first.ideaId) continue;
    assert.deepEqual(
      graded.reviews.find((item) => item.ideaId === review.ideaId),
      review,
    );
  }
});
