import assert from "node:assert/strict";
import { test } from "node:test";
import { emptyLibrary } from "./library.ts";
import { buildFeed } from "./feed.ts";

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
