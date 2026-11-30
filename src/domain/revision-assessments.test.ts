import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { openDynamicCatalog } from "./dynamic-catalog.ts";
import { emptyLibrary, markRead } from "./library.ts";
import { gradeReview, dueReviews } from "./reviews.ts";
import { ideas } from "./catalog.ts";
import { pinReflectionEdit, saveReflectionEdit } from "./reflection-edit.ts";

const opened = openDynamicCatalog(
  { packs: [], history: [], retainedIndex: [] },
  async (bytes) => createHash("sha256").update(bytes).digest("hex"),
);
test("a saved assessment pins its displayed verified card and independently pins a new reflection", async () => {
  const catalog = await opened;
  const idea = ideas[0];
  const library = markRead(emptyLibrary(), idea.id);
  const reference = catalog.cardContext(idea.id)!.reference;
  const expected = { revision: reference.revision, digest: reference.digest };
  const graded = gradeReview(
    library,
    idea.id,
    "remembered",
    "  My new thought.  ",
    100,
    idea,
    undefined,
    library.reviews[0],
    catalog,
    expected,
  );
  assert.deepEqual(graded.reviews[0].assessmentRevision, expected);
  assert.deepEqual(graded.reviews[0].reflectionRevision, expected);
  assert.equal(graded.reviews[0].reflection, "My new thought.");
  assert.equal(library.reviews[0].assessmentRevision, null);
});

test("grading refuses a stale displayed revision even when card prose still matches", async () => {
  const catalog = await opened;
  const idea = ideas[0];
  const library = markRead(emptyLibrary(), idea.id);
  assert.throws(
    () =>
      gradeReview(
        library,
        idea.id,
        "again",
        "Still here.",
        100,
        idea,
        undefined,
        library.reviews[0],
        catalog,
        { revision: 2, digest: "b".repeat(64) },
      ),
    /revision.*changed|content.*changed/i,
  );
  assert.equal(library.reviews[0].attempts, 0);
});

test("unchanged reflection text keeps its unknown association during a newly pinned assessment", async () => {
  const catalog = await opened;
  const idea = ideas[0];
  const library = markRead(emptyLibrary(), idea.id);
  library.reviews[0].reflection = "Legacy thought.";
  const reference = catalog.cardContext(idea.id)!.reference;
  const expected = { revision: reference.revision, digest: reference.digest };
  for (const text of ["", " Legacy thought. "]) {
    const graded = gradeReview(
      library,
      idea.id,
      "remembered",
      text,
      100,
      idea,
      undefined,
      library.reviews[0],
      catalog,
      expected,
    );
    assert.equal(graded.reviews[0].reflectionRevision, null);
    assert.deepEqual(graded.reviews[0].assessmentRevision, expected);
    assert.equal(graded.reviews[0].reflection, "Legacy thought.");
  }
});

test("missing pack cards are excluded from due queues without changing dates or the user's pause choice", async () => {
  const catalog = await opened;
  const library = emptyLibrary();
  const id = "pack:missing:card:one";
  library.externalCards = [{ id, title: "Retained", packTitle: "Missing" }];
  library.readIds = [id];
  library.reviews = [
    {
      ideaId: id,
      dueAt: 10,
      lastReviewedAt: 1,
      step: 1,
      attempts: 1,
      reflection: "Kept.",
      suspended: false,
      reflectionRevision: null,
      assessmentRevision: null,
    },
  ];
  const before = JSON.stringify(library);
  assert.deepEqual(dueReviews(library, 100, undefined, [], catalog), []);
  assert.equal(JSON.stringify(library), before);
  assert.throws(
    () =>
      gradeReview(
        library,
        id,
        "again",
        "",
        100,
        undefined,
        undefined,
        library.reviews[0],
        catalog,
      ),
    /changed|unavailable/,
  );
  assert.throws(() => markRead(library, id), /unavailable/);
});

test("an editor opened against verified content refuses saving without that verified current context", async () => {
  const catalog = await opened;
  const library = markRead(emptyLibrary(), ideas[0].id);
  library.reviews[0].reflection = "Kept legacy note.";
  const pin = pinReflectionEdit(library, ideas[0].id, catalog);
  assert.throws(
    () => saveReflectionEdit(library, pin, "Changed note."),
    /revision|verified content/,
  );
  const saved = saveReflectionEdit(library, pin, "Changed note.", catalog);
  assert.equal(saved.reviews[0].reflection, "Changed note.");
  assert.equal(saved.reviews[0].reflectionRevision, null);
});

test("an assessment with recorded editorial context cannot silently lose it through a context-free caller", async () => {
  const catalog = await opened;
  const idea = ideas[0];
  const library = markRead(emptyLibrary(), idea.id);
  const ref = catalog.cardContext(idea.id)!.reference;
  library.reviews[0].assessmentRevision = {
    revision: ref.revision,
    digest: ref.digest,
  };
  const before = JSON.stringify(library);
  assert.throws(
    () => gradeReview(library, idea.id, "again", "", 100, idea),
    /verified.*context|revision/i,
  );
  assert.equal(JSON.stringify(library), before);
});
