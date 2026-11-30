import assert from "node:assert/strict";
import test from "node:test";
import { ideas } from "./catalog.ts";
import {
  buildIdeaShare,
  buildSourceShare,
  shareableSourceUrl,
} from "./idea-sharing.ts";
import type { PersonalIdea } from "./personal-ideas.ts";
import { findStory, type Story } from "./stories.ts";

const darwinStory = findStory("story-darwin-origin-of-species")!;
const darwinUrl =
  "https://darwin-online.org.uk/content/frameset?itemID=F373&viewtype=text&pageseq=1";

test("personal source sharing is opt in and never grants permission to share writing", () => {
  const idea: PersonalIdea = {
    id: "personal-source",
    originId: "personal-source",
    createdAt: 10,
    updatedAt: 10,
    title: "Look closely",
    body: "Observe before explaining.",
    prompt: "How?",
    topic: "Attention",
    sourceAttachment: {
      url: "https://example.org/observations",
      label: "Observation guide",
    },
  };
  const unchanged = JSON.stringify(idea);
  assert.throws(
    () => buildIdeaShare(idea, { includeSource: true }),
    /permission/i,
  );
  assert.doesNotMatch(
    buildIdeaShare(idea, { includePersonal: true }).message,
    /example\.org|Observation guide/,
  );
  assert.equal(
    buildIdeaShare(idea, { includePersonal: true, includeSource: true })
      .message,
    "Look closely\n\nObserve before explaining.\n\nA personal idea, shared with Noodlepip.\nSource: Observation guide\nhttps://example.org/observations",
  );
  assert.equal(JSON.stringify(idea), unchanged);
});

test("an original-series summary keeps its guarded public provenance link", () => {
  const story = findStory("story-original-attention-1")!;
  assert(buildSourceShare(story).message.includes(story.sourceUrl));
});

test("a whole public source summary names the source, bounded card titles and guarded URL only", () => {
  const share = buildSourceShare(darwinStory);
  assert.equal(share.title, "On the Origin of Species");
  assert.equal(
    share.message,
    [
      "On the Origin of Species",
      "By Charles Darwin",
      "",
      "Cards:",
      "- How pigeon breeders proved traits can diverge",
      "- Why rapid reproduction creates a struggle for life",
      "- Natural selection edits populations without a plan",
      "- Specialization splits one lineage into a branching tree",
      "- Why Darwin confronted missing fossils and complex eyes",
      "",
      "Noodlepip editorial overview",
      "Source: On the Origin of Species — Charles Darwin",
      darwinUrl,
    ].join("\n"),
  );
  assert.doesNotMatch(
    share.message,
    /pocket|saved|collection|learned|history/i,
  );
});

test("a source summary bounds long card lists and says how many cards were left out", () => {
  const longStory: Story = {
    ...darwinStory,
    ideaIds: ideas.slice(0, 8).map((idea) => idea.id),
  };
  const share = buildSourceShare(longStory);
  const cardLines = share.message
    .split("\n")
    .filter((line) => line.startsWith("- "));
  assert.equal(cardLines.length, 6);
  assert.ok(share.message.includes("Plus 2 more cards in the full story."));
});

test("a source summary with an unsafe source link keeps attribution but omits the link", () => {
  const share = buildSourceShare({
    ...darwinStory,
    sourceUrl: "http://darwin-online.org.uk/",
  });
  assert.ok(
    share.message.endsWith(
      "Noodlepip editorial overview\nSource: On the Origin of Species — Charles Darwin",
    ),
  );
  assert.ok(!share.message.includes("http"));
});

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
    sourceAttachment: null,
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

test("title-only and full-card idea previews keep attribution and differ only by card body", () => {
  const idea = ideas.find(
    (item) => item.id === "discovery-darwin-natural-selection",
  )!;
  const attribution = `Noodlepip editorial takeaway\nSource: On the Origin of Species — Charles Darwin\n${darwinUrl}`;
  assert.equal(
    buildIdeaShare(idea, { mode: "title-only" }).message,
    `${idea.title}\n\n${attribution}`,
  );
  assert.equal(
    buildIdeaShare(idea, { mode: "full-card" }).message,
    buildIdeaShare(idea).message,
  );
  assert.ok(buildIdeaShare(idea).message.includes(idea.body));
});

test("title-only and full-card source summaries differ only by card bodies", () => {
  const titleOnly = buildSourceShare(darwinStory, { mode: "title-only" });
  const fullCard = buildSourceShare(darwinStory, { mode: "full-card" });
  const firstCard = ideas.find(
    (idea) => idea.id === "discovery-darwin-domestic-pigeons",
  )!;
  assert.ok(!titleOnly.message.includes(firstCard.body));
  assert.ok(
    fullCard.message.includes(
      `How pigeon breeders proved traits can diverge\n${firstCard.body}`,
    ),
  );
  assert.ok(fullCard.message.endsWith(titleOnly.message.split("\n\n").at(-1)!));
  assert.ok(
    titleOnly.message.endsWith(
      "Noodlepip editorial overview\nSource: On the Origin of Species — Charles Darwin\n" +
        darwinUrl,
    ),
  );
});

test("choosing a preview mode never grants permission to share personal writing", () => {
  const personal: PersonalIdea = {
    id: "personal-mode",
    originId: "personal-origin",
    createdAt: 10,
    updatedAt: 20,
    sourceAttachment: null,
    title: "My mode thought",
    topic: "Attention",
    body: "A short private note.",
    prompt: "My question?",
  };
  assert.throws(
    () => buildIdeaShare(personal, { mode: "title-only" }),
    /permission/i,
  );
  assert.throws(
    () => buildIdeaShare(personal, { mode: "full-card" }),
    /permission/i,
  );
  assert.equal(
    buildIdeaShare(personal, { mode: "title-only", includePersonal: true })
      .message,
    "My mode thought\n\nA personal idea, shared with Noodlepip.",
  );
});

test("source share optionally removes named UTM keys while preserving raw resource query and fragment", () => {
  const sourceUrl =
    "https://example.org/read?itemID=F373&%75tm_source=feed&UTM_MEDIUM=email&signature=a%20b&tag=one&tag=two#section-4";
  const story = { ...darwinStory, sourceUrl };
  assert.ok(buildSourceShare(story).message.includes(sourceUrl));
  const share = buildSourceShare(story, { omitTracking: true });
  assert.ok(
    share.message.includes(
      "https://example.org/read?itemID=F373&signature=a%20b&tag=one&tag=two#section-4",
    ),
  );
  assert.doesNotMatch(share.message, /utm_/i);
  assert.equal(story.sourceUrl, sourceUrl);
});

test("tracking choice is limited to the exact documented keys and never makes an unsafe URL shareable", () => {
  const keys = [
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_term",
    "utm_content",
    "utm_id",
    "utm_source_platform",
    "utm_creative_format",
    "utm_marketing_tactic",
  ];
  const story = {
    ...darwinStory,
    sourceUrl: `https://example.org/read?${keys.map((key) => `${key}=x`).join("&")}&utm_custom=keep&cursor=a+b#utm_source=inside-fragment`,
  };
  const message = buildSourceShare(story, { omitTracking: true }).message;
  assert.ok(
    message.endsWith(
      "https://example.org/read?utm_custom=keep&cursor=a+b#utm_source=inside-fragment",
    ),
  );
  for (const sourceUrl of [
    "https://example.org/read?token=secret&utm_source=x",
    "https://localhost/read?utm_source=x",
  ]) {
    assert.doesNotMatch(
      buildSourceShare({ ...darwinStory, sourceUrl }, { omitTracking: true })
        .message,
      /https:/,
    );
  }
  assert.ok(
    buildSourceShare(
      {
        ...darwinStory,
        sourceUrl: "https://example.org/read?utm_source=x#part",
      },
      { omitTracking: true },
    ).message.endsWith("https://example.org/read#part"),
  );
});
