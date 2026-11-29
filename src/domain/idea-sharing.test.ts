import assert from "node:assert/strict";
import test from "node:test";
import { ideas } from "./catalog.ts";
import { buildIdeaShare, shareableSourceUrl } from "./idea-sharing.ts";
import type { PersonalIdea } from "./personal-ideas.ts";

test("a sourced idea shares its text with source and editorial attribution", () => {
  const idea = ideas.find(
    (item) => item.id === "discovery-darwin-natural-selection",
  )!;
  const share = buildIdeaShare(idea);
  assert.equal(share.title, idea.title);
  assert.ok(share.message.startsWith(`${idea.title}\n\n${idea.body}\n\n`));
  assert.ok(
    share.message.includes("Source: On the Origin of Species — Charles Darwin"),
  );
  assert.ok(share.message.includes("https://darwin-online.org.uk/"));
  assert.ok(share.message.includes("Noodlepip editorial takeaway"));
  assert.ok(!share.message.includes("MIT"));
  assert.ok(!share.message.includes("localhost"));
});

test("source attribution accepts public HTTPS URLs and rejects unsafe or local destinations", () => {
  assert.equal(
    shareableSourceUrl("https://www.w3.org/WAI/"),
    "https://www.w3.org/WAI/",
  );
  for (const unsafe of [
    "javascript:alert(1)",
    "http://example.com",
    "https://user:pass@example.com",
    "https://localhost:8082/story",
    "https://127.0.0.1/",
    "https://[::1]/",
    "https://example.local/",
    "https://localhost./",
    "https://router.lan/",
    "https://x.internal/",
    "https://example.com/?access_token=private",
    "https://good.example/\ninjected",
  ])
    assert.equal(shareableSourceUrl(unsafe), null);
});

test("changed text carrying a catalog ID still needs personal-sharing permission", () => {
  const original = ideas[0];
  assert.throws(
    () => buildIdeaShare({ ...original, body: "My private replacement" }),
    /permission/i,
  );
});

test("personal writing needs fresh explicit permission and shares no private metadata", () => {
  const idea: PersonalIdea & { reflection: string } = {
    id: "personal-weekend",
    originId: "personal-origin",
    createdAt: 10,
    updatedAt: 20,
    title: "My weekend thought",
    topic: "Attention",
    body: "A walk without notifications.",
    prompt: "My private question?",
    reflection: "A secret reflection",
  };
  assert.throws(() => buildIdeaShare(idea), /permission/i);
  const share = buildIdeaShare(idea, { includePersonal: true });
  assert.equal(
    share.message,
    "My weekend thought\n\nA walk without notifications.\n\nA personal idea, shared with Noodlepip.",
  );
  assert.ok(!share.message.includes(idea.prompt));
  assert.ok(!share.message.includes(idea.reflection));
  assert.ok(!share.message.includes(idea.originId));
  assert.throws(() => buildIdeaShare(idea), /permission/i);
});
