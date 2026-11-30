import assert from "node:assert/strict";
import test from "node:test";
import { ideas } from "./catalog.ts";
import { emptyLibrary, markRead } from "./library.ts";
import { dueReviews, gradeReview, previewReviewDueAt } from "./reviews.ts";

test("collection recall contains only due members and keeps the full library unchanged", () => {
  let library = markRead(markRead(emptyLibrary(), ideas[0].id), ideas[1].id);
  library = {
    ...library,
    collections: [
      ...library.collections,
      { id: "one", name: "One", description: "", ideaIds: [ideas[1].id] },
    ],
  };
  const before = JSON.stringify(library);
  assert.deepEqual(
    dueReviews(library, 1000, "one").map((item) => item.ideaId),
    [ideas[1].id],
  );
  assert.deepEqual(dueReviews(library, 1000, "missing"), []);
  assert.equal(JSON.stringify(library), before);
});

test("preview and save share a fixed timestamp and real schedule without changing the library", () => {
  const library = markRead(emptyLibrary(), ideas[0].id);
  library.reviews[0] = {
    ...library.reviews[0],
    step: 2,
    attempts: 2,
    lastReviewedAt: 1,
  };
  const before = JSON.stringify(library);
  assert.equal(
    previewReviewDueAt(library, ideas[0].id, "remembered", 1000),
    604801000,
  );
  assert.equal(
    previewReviewDueAt(library, ideas[0].id, "again", 1000),
    86401000,
  );
  assert.equal(JSON.stringify(library), before);
  assert.equal(
    gradeReview(library, ideas[0].id, "remembered", "draft", 1000).reviews[0]
      .dueAt,
    604801000,
  );
  assert.equal(
    previewReviewDueAt(library, ideas[0].id, "remembered", 61000),
    604861000,
  );
});

test("session exclusions never grade or reschedule a due review", () => {
  const library = markRead(markRead(emptyLibrary(), ideas[0].id), ideas[1].id);
  const before = JSON.stringify(library);
  assert.deepEqual(
    dueReviews(library, 1000, undefined, [ideas[0].id]).map(
      (item) => item.ideaId,
    ),
    [ideas[1].id],
  );
  assert.equal(JSON.stringify(library), before);
  assert.equal(dueReviews(library, 1000).length, 2);
});

test("grading rechecks collection membership in the current library after a queued removal", () => {
  const library = markRead(emptyLibrary(), ideas[0].id);
  library.collections.push({
    id: "scope",
    name: "Scope",
    description: "",
    ideaIds: [],
  });
  const before = JSON.stringify(library);
  assert.throws(
    () =>
      gradeReview(
        library,
        ideas[0].id,
        "remembered",
        "keep draft",
        1000,
        ideas[0],
        "scope",
      ),
    /no longer.*collection/i,
  );
  assert.equal(JSON.stringify(library), before);
});

test("grading refuses a changed schedule instead of saving a date different from its preview", () => {
  const library = markRead(emptyLibrary(), ideas[0].id);
  const expected = { ...library.reviews[0] };
  library.reviews[0] = {
    ...expected,
    step: 1,
    attempts: 1,
    reflection: "restored",
  };
  assert.throws(
    () =>
      gradeReview(
        library,
        ideas[0].id,
        "remembered",
        "old draft",
        1000,
        ideas[0],
        undefined,
        expected,
      ),
    /schedule changed/i,
  );
  assert.equal(library.reviews[0].reflection, "restored");
});
