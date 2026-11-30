import { createHash } from "node:crypto";
export const title = "A tiny original bridge experiment";
export const body =
  "Fold one sheet into a ridge before comparing how it spans two books. Keep the books and sheet the same so the fold is the change you are exploring. This is an original test-owned example, not an engineering safety guide.";
export function buildLocalPackFixture(
  overrides: {
    version?: string;
    body?: string;
    revision?: number;
    language?: string;
    packId?: string;
    title?: string;
    packTitle?: string;
  } = {},
) {
  const payloadText = JSON.stringify({
    formatVersion: 1,
    cards: [
      {
        id: "one",
        title: overrides.title ?? title,
        body: overrides.body ?? body,
        prompt: "What did you keep the same?",
        topic: "Learning",
      },
    ],
    stories: [
      {
        id: "source",
        title: overrides.packTitle ?? "Original local experiments",
        subtitle: "One small comparison",
        author: "Noodlepip test authors",
        kind: "original",
        sourceUrl: "",
        topic: "Learning",
        accent: "#245C4F",
        ideaIds: ["one"],
        summary:
          "Original test-owned material for exercising local installation.",
      },
    ],
    checks: [],
    media: [],
  });
  return JSON.stringify({
    format: "noodlepip.content-pack",
    formatVersion: 1,
    manifest: {
      packId: overrides.packId ?? "original-test",
      version: overrides.version ?? "1.0.0",
      title: overrides.packTitle ?? "Original local experiments",
      description:
        "Original test-owned content, used only for local acceptance.",
      sizeBytes: Buffer.byteLength(payloadText),
      sha256: createHash("sha256").update(payloadText).digest("hex"),
      license: "CC0-1.0",
      cardCount: 1,
      minAppVersion: "0.25.0",
      language: overrides.language ?? "en",
    },
    payloadText,
    language: overrides.language ?? "en",
    attribution: {
      label: "Original Noodlepip test authors; CC0-1.0 declaration",
      url: "https://example.org/original-test",
    },
    revisions: [
      { kind: "card", itemId: "one", revision: overrides.revision ?? 1 },
      { kind: "story", itemId: "source", revision: overrides.revision ?? 1 },
    ],
    tombstones: [],
  });
}
export const raw = buildLocalPackFixture();
export const cardId = "pack:original-test:card:one";
