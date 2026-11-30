import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addCollection,
  emptyLibrary,
  markRead,
  toggleSaved,
} from "./library.ts";
import { findStory, stories, storyForIdea } from "./stories.ts";
import { ideas, ideaTopics } from "./catalog.ts";
import {
  buildFeed,
  type FeedEntry,
  firstUnlearnedInSource,
  kindLanding,
  sourceKindOnly,
  summarizeMix,
  unseenOnly,
} from "./feed.ts";

test("a discovery session has unique complete ideas and deterministic ordering without mutating learning state", () => {
  const library = emptyLibrary();
  const before = structuredClone(library);
  const first = buildFeed(library, { seed: 7 });
  assert.ok(first.length >= 30);
  assert.equal(new Set(first.map((entry) => entry.idea.id)).size, first.length);
  assert.ok(
    first.every(
      (entry) =>
        entry.idea.body.trim() && entry.hook.trim() && entry.reason.trim(),
    ),
  );
  assert.deepEqual(buildFeed(library, { seed: 7 }), first);
  assert.deepEqual(library, before);
});

test("an explicitly refreshed session can rotate equal candidates without changing saved interests", () => {
  const library = emptyLibrary();
  assert.notDeepEqual(
    buildFeed(library, { seed: 1 }).map((entry) => entry.idea.id),
    buildFeed(library, { seed: 42 }).map((entry) => entry.idea.id),
  );
  assert.deepEqual(library.discovery.interests, []);
});

test("mixed discovery introduces several topics instead of repeating one source throughout a session", () => {
  const session = buildFeed(emptyLibrary(), { seed: 9 }).slice(0, 10);
  assert.ok(
    new Set(session.slice(0, 5).map((entry) => entry.idea.topic)).size >= 3,
  );
  for (let index = 2; index < session.length; index++)
    assert.ok(
      !(
        session[index].storyId === session[index - 1].storyId &&
        session[index].storyId === session[index - 2].storyId
      ),
    );
});

test("interests guide the next session while unseen ideas outrank previously seen cards", () => {
  const library = emptyLibrary();
  library.discovery.interests = ["Learning"];
  assert.equal(buildFeed(library)[0].idea.topic, "Learning");
  library.discovery.seenIds = buildFeed(library, { topic: "Learning" }).map(
    (entry) => entry.idea.id,
  );
  assert.ok(!library.discovery.seenIds.includes(buildFeed(library)[0].idea.id));
});

test("topic browsing shows only that topic and keeps dismissed ideas out", () => {
  const library = emptyLibrary();
  const candidate = buildFeed(library).find(
    (entry) => entry.idea.topic === "Learning",
  )!;
  library.discovery.dismissedIds = [candidate.idea.id];
  const result = buildFeed(library, { topic: "Learning" });
  assert.ok(result.length > 0);
  assert.ok(result.every((entry) => entry.idea.topic === "Learning"));
  assert.ok(!result.some((entry) => entry.idea.id === candidate.idea.id));
});

test("continuing a source starts at its earliest unlearned card, whatever position was saved", () => {
  const story = findStory("story-snow-cholera-1854")!;
  const library = markRead(emptyLibrary(), story.ideaIds[0]);
  library.discovery.storyPositions = { [story.id]: story.ideaIds[4] };
  assert.deepEqual(firstUnlearnedInSource(library, story.id), {
    ideaId: story.ideaIds[1],
    allLearned: false,
  });
});

test("a fully learned source offers start-again from its first card and keeps every learned mark", () => {
  const story = findStory("story-snow-cholera-1854")!;
  let library = emptyLibrary();
  for (const id of story.ideaIds) library = markRead(library, id);
  const before = structuredClone(library);
  assert.deepEqual(firstUnlearnedInSource(library, story.id), {
    ideaId: story.ideaIds[0],
    allLearned: true,
  });
  assert.deepEqual(library, before);
  assert.equal(firstUnlearnedInSource(library, "no-such-source"), undefined);
});

test("previewing the next session counts its real Read, Watch and Try cards and topics without touching the queue", () => {
  const library = emptyLibrary();
  const queue = buildFeed(library, { seed: 7 });
  const next = queue.slice(5, 10);
  const presentations = { read: 0, watch: 0, try: 0 };
  const topics: Record<string, number> = {};
  for (const entry of next) {
    presentations[entry.presentation] += 1;
    topics[entry.idea.topic] = (topics[entry.idea.topic] ?? 0) + 1;
  }
  const before = structuredClone(library);
  const preview = summarizeMix(next);
  assert.equal(preview.cards, 5);
  assert.deepEqual(preview.presentations, presentations);
  assert.deepEqual(preview.topics, topics);
  assert.deepEqual(library, before);
  assert.deepEqual(buildFeed(library, { seed: 7 }), queue);
});

test("unseen-only drops cards already shown and never reads seen as learned", () => {
  const queue = buildFeed(emptyLibrary(), { seed: 3 });
  const seen = queue.slice(1, 4).map((entry) => entry.idea.id);
  // Learned in an earlier session but never shown here: it must stay.
  const learnedUnseen = queue[0].idea.id;
  const library = markRead(emptyLibrary(), learnedUnseen);
  const kept = unseenOnly(queue, library.discovery.seenIds.concat(seen));
  assert.equal(kept.length, queue.length - 3);
  assert.ok(kept.every((entry) => !seen.includes(entry.idea.id)));
  assert.equal(kept[0].idea.id, learnedUnseen);
});

test("a card lists the interest signal only when its topic is one the reader chose", () => {
  const library = emptyLibrary();
  library.discovery.interests = ["Learning"];
  for (const entry of buildFeed(library, { seed: 5 })) {
    const listed = entry.signals.some((signal) => signal.kind === "interest");
    assert.equal(listed, entry.idea.topic === "Learning");
  }
});

test("a saved-topic signal appears only on cards from a topic the reader has saved", () => {
  const saved = ideas.find((idea) => idea.topic === "Science")!;
  const library = toggleSaved(
    addCollection(emptyLibrary(), "Mine", "c1"),
    saved.id,
    "c1",
  );
  for (const entry of buildFeed(library, { seed: 5 })) {
    const listed = entry.signals.some(
      (signal) => signal.kind === "saved-topic",
    );
    assert.equal(listed, entry.idea.topic === "Science");
  }
  assert.ok(
    buildFeed(emptyLibrary(), { seed: 5 }).every(
      (entry) =>
        !entry.signals.some(
          (signal) =>
            signal.kind === "saved-topic" || signal.kind === "interest",
        ),
    ),
  );
});

test("unlearned and unseen signals match exactly what the reader has learned and shown", () => {
  const queue = buildFeed(emptyLibrary(), { seed: 2 });
  const library = markRead(emptyLibrary(), queue[0].idea.id);
  library.discovery.seenIds = queue.slice(1, 4).map((entry) => entry.idea.id);
  for (const entry of buildFeed(library, { seed: 2 })) {
    assert.equal(
      entry.signals.some((signal) => signal.kind === "unlearned"),
      !library.readIds.includes(entry.idea.id),
    );
    assert.equal(
      entry.signals.some((signal) => signal.kind === "unseen"),
      !library.discovery.seenIds.includes(entry.idea.id),
    );
  }
});

test("variety signals appear only when a card differs from the two cards before it", () => {
  const entries = buildFeed(emptyLibrary(), { seed: 9 });
  for (let index = 1; index < 12; index++) {
    const entry = entries[index];
    const recent = entries.slice(Math.max(0, index - 2), index);
    const listed = (kind: string) =>
      entry.signals.some((signal) => signal.kind === kind);
    assert.equal(
      listed("topic-variety"),
      recent.every((item) => item.idea.topic !== entry.idea.topic),
    );
    assert.equal(
      listed("source-variety"),
      entry.storyId !== undefined &&
        recent.every((item) => item.storyId !== entry.storyId),
    );
  }
});

test("a tie-break signal appears when session order decided between equally ranked cards", () => {
  const first = buildFeed(emptyLibrary(), { seed: 7 })[0];
  assert.ok(first.signals.some((signal) => signal.kind === "tie-break"));
  assert.equal(storyForIdea(first.idea.id)?.id, first.storyId);
});

test("a source repeats next to another card only when that card says the rule was relaxed", () => {
  // Source repeats are allowed only when the step had no other source to offer.
  const source = (entry: FeedEntry) => entry.storyId ?? entry.idea.id;
  const relaxed = (entry: FeedEntry) =>
    entry.signals.some((signal) => signal.kind === "source-relaxed");
  for (let seed = 0; seed < 20; seed++) {
    const queue = buildFeed(emptyLibrary(), { seed });
    for (let index = 1; index < queue.length; index++) {
      const repeats = source(queue[index]) === source(queue[index - 1]);
      assert.equal(
        relaxed(queue[index]),
        repeats,
        `seed ${seed}, card ${index + 1}: relaxed reason must match a repeat`,
      );
    }
  }
});

test("when one source is all a step offers, its cards stay and say the source repeats", () => {
  const darwin = findStory("story-darwin-origin-of-species")!;
  const others = ideas.filter((idea) => !darwin.ideaIds.includes(idea.id));
  const library = others.reduce(
    (state, idea) => markRead(state, idea.id),
    emptyLibrary(),
  );
  const queue = buildFeed(library, { seed: 3 });
  const run = queue.slice(0, darwin.ideaIds.length);
  assert.deepEqual(
    run.map((entry) => entry.idea.id).sort(),
    [...darwin.ideaIds].sort(),
  );
  run.forEach((entry, index) =>
    assert.equal(
      entry.signals.some((signal) => signal.kind === "source-relaxed"),
      index > 0,
      `card ${index + 1} relaxed-rule reason`,
    ),
  );
  // Once the reader's unlearned cards from that source are gone, another source is open again.
  assert.notEqual(queue[run.length].storyId, darwin.id);
  assert.ok(
    !queue[run.length].signals.some(
      (signal) => signal.kind === "source-relaxed",
    ),
  );
});

/** Book-backed ideas, read from the story data rather than from the rule under test. */
function bookIdeaIds(): Set<string> {
  return new Set(
    stories
      .filter((story) => story.kind === "book")
      .flatMap((story) => story.ideaIds),
  );
}

test("a books-only session keeps only book-backed cards in their ranked order", () => {
  const queue = buildFeed(emptyLibrary(), { seed: 7 });
  const bookIds = bookIdeaIds();
  const books = sourceKindOnly(queue, "book");
  assert.equal(books.length, bookIds.size);
  assert.deepEqual(
    books.map((entry) => entry.idea.id),
    queue.map((entry) => entry.idea.id).filter((id) => bookIds.has(id)),
  );
});

test("restoring All brings back every kind, and each card is counted under exactly one kind", () => {
  const queue = buildFeed(emptyLibrary(), { seed: 7 });
  // The session stays frozen; All is the whole queue again, not a copy of the books.
  assert.deepEqual(sourceKindOnly(queue, "all"), queue);
  assert.ok(sourceKindOnly(queue, "book").length < queue.length);
  for (const kind of ["book", "article", "original"] as const) {
    const inStories = new Set(
      stories
        .filter((story) => story.kind === kind)
        .flatMap((story) => story.ideaIds),
    );
    assert.equal(
      sourceKindOnly(queue, kind).length,
      queue.filter((entry) => inStories.has(entry.idea.id)).length,
    );
  }
  const total = (["book", "article", "original"] as const).reduce(
    (sum, kind) => sum + sourceKindOnly(queue, kind).length,
    0,
  );
  assert.equal(total, queue.length);
});

test("a source kind composes with unseen-only and interests without adding or reordering cards", () => {
  const library = emptyLibrary();
  library.discovery.interests = ["Learning"];
  const queue = buildFeed(library, { seed: 4 });
  const seen = queue.slice(0, 3).map((entry) => entry.idea.id);
  const composed = sourceKindOnly(unseenOnly(queue, seen), "article");
  assert.deepEqual(
    composed.map((entry) => entry.idea.id),
    unseenOnly(sourceKindOnly(queue, "article"), seen).map(
      (entry) => entry.idea.id,
    ),
  );
  assert.ok(composed.every((entry) => queue.includes(entry)));
  assert.ok(composed.every((entry) => !seen.includes(entry.idea.id)));
});

test("a kind with no cards in this session is empty instead of borrowed from another kind", () => {
  const library = emptyLibrary();
  library.preferences.hiddenTopics = ideaTopics.filter(
    (topic) => topic !== "Science",
  );
  const queue = buildFeed(library, { seed: 3 });
  assert.ok(queue.length > 0);
  assert.ok(queue.every((entry) => entry.idea.topic === "Science"));
  assert.deepEqual(sourceKindOnly(queue, "original"), []);
  assert.ok(sourceKindOnly(queue, "book").length > 0);
});

test("a card still in the chosen kind stays on show when the kind changes", () => {
  const queue = buildFeed(emptyLibrary(), { seed: 7 });
  const bookIds = bookIdeaIds();
  const book = queue.find((entry) => bookIds.has(entry.idea.id))!;
  assert.equal(kindLanding(queue, "book", book.idea.id), book.idea.id);
});

test("a card that leaves the chosen kind lands on the nearest card of that kind after it", () => {
  const queue = buildFeed(emptyLibrary(), { seed: 7 });
  const bookIds = bookIdeaIds();
  const start = queue.findIndex((entry) => !bookIds.has(entry.idea.id));
  const expected = queue
    .slice(start + 1)
    .find((entry) => bookIds.has(entry.idea.id));
  assert.ok(expected);
  assert.equal(
    kindLanding(queue, "book", queue[start].idea.id),
    expected.idea.id,
  );
});

test("with no matching card after it, a card that leaves the kind lands on the nearest one before it", () => {
  const queue = buildFeed(emptyLibrary(), { seed: 7 });
  const bookIds = bookIdeaIds();
  const lastBook = queue.reduce(
    (found, entry, index) => (bookIds.has(entry.idea.id) ? index : found),
    -1,
  );
  assert.ok(lastBook < queue.length - 1);
  assert.equal(
    kindLanding(queue, "book", queue[queue.length - 1].idea.id),
    queue[lastBook].idea.id,
  );
});

test("a kind change with no card on show starts at the kind's first card, and an absent kind has no landing", () => {
  const queue = buildFeed(emptyLibrary(), { seed: 7 });
  const bookIds = bookIdeaIds();
  assert.equal(
    kindLanding(queue, "book", null),
    queue.find((entry) => bookIds.has(entry.idea.id))?.idea.id,
  );
  const library = emptyLibrary();
  library.preferences.hiddenTopics = ideaTopics.filter(
    (topic) => topic !== "Science",
  );
  const scienceOnly = buildFeed(library, { seed: 3 });
  assert.equal(
    kindLanding(scienceOnly, "original", scienceOnly[0].idea.id),
    undefined,
  );
});
