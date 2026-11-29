import { ideas, ideaTopics, type Idea } from "./catalog.ts";
import type { Library } from "./library.ts";
import { storyForIdea } from "./stories.ts";
import { activityForIdea } from "./activities.ts";
import { videosForIdea } from "./videos.ts";

export const feedFormats = ["all", "read", "watch", "try"] as const;
export type FeedFormat = (typeof feedFormats)[number];

export interface FeedEntry {
  presentation: Exclude<FeedFormat, "all">;
  idea: Idea;
  hook: string;
  takeaway: string;
  series: string;
  position: number;
  total: number;
  accent: string;
  reason: string;
  storyId?: string;
  source?: { label: string; url: string };
}
export const feedTopics = ideaTopics;
const feedAccents: Record<Idea["topic"], string> = {
  Science: "#B8E8D2",
  History: "#F1CBB2",
  Technology: "#A9D4F0",
  Philosophy: "#D9C2F2",
  Creativity: "#F1B8CB",
  Attention: "#D9E7AD",
  Learning: "#ABCFE7",
  Decisions: "#EDBD96",
};
export function buildFeed(
  library: Library,
  options: { topic?: string; seed?: number; format?: FeedFormat } = {},
): readonly FeedEntry[] {
  const saved = new Set(
    library.collections.flatMap((collection) => collection.ideaIds),
  );
  const savedTopics = new Set(
    ideas.filter((idea) => saved.has(idea.id)).map((idea) => idea.topic),
  );
  const rotation = (id: string) => {
    let value = options.seed ?? 0;
    for (const char of id)
      value =
        (Math.imul(value, 1664525) + char.charCodeAt(0) + 1013904223) >>> 0;
    return value / 4294967296;
  };
  const score = (idea: Idea) =>
    (library.discovery.seenIds.includes(idea.id) ? 0 : 100) +
    (library.discovery.interests.includes(idea.topic) ? 20 : 0) +
    (savedTopics.has(idea.topic) ? 5 : 0) +
    (idea.id.startsWith("discovery-") ? 3 : 0) +
    rotation(idea.id);
  const pending = ideas.filter(
    (idea) =>
      (!options.topic ||
        options.topic === "All" ||
        idea.topic === options.topic) &&
      !library.preferences.hiddenTopics.includes(idea.topic) &&
      !library.discovery.dismissedIds.includes(idea.id),
  );
  const supports = (idea: Idea, format: FeedFormat) =>
    format === "watch"
      ? videosForIdea(idea.id).length > 0
      : format === "try"
        ? Boolean(activityForIdea(idea.id))
        : true;
  // A card's editorial presentation is stable when history reranks its position.
  const primaryPresentation = (idea: Idea): Exclude<FeedFormat, "all"> => {
    const activity = activityForIdea(idea.id);
    const hasVideo = videosForIdea(idea.id).length > 0;
    return activity && (!hasVideo || activity.preferredInFeed)
      ? "try"
      : hasVideo
        ? "watch"
        : "read";
  };
  const mixed = !options.format || options.format === "all";
  const eligible = pending.filter((idea) =>
    supports(idea, options.format ?? "all"),
  );
  pending.splice(0, pending.length, ...eligible);
  const ordered: Idea[] = [];
  const presentations: Exclude<FeedFormat, "all">[] = [];
  while (pending.length) {
    const unlearned = pending.filter(
      (idea) => !library.readIds.includes(idea.id),
    );
    const learning = unlearned.length ? unlearned : pending;
    const unseen = learning.filter(
      (idea) => !library.discovery.seenIds.includes(idea.id),
    );
    const fresh = unseen.length ? unseen : learning;
    const interested = fresh.filter((idea) =>
      library.discovery.interests.includes(idea.topic),
    );
    // Format variety is a tie-break inside the reader's interests, not an override.
    const base = interested.length ? interested : fresh;
    const wanted =
      options.format && options.format !== "all"
        ? options.format
        : (["read", "watch", "try", "read", "read"] as const)[
            ordered.length % 5
          ];
    const matching = base.filter((idea) =>
      mixed ? primaryPresentation(idea) === wanted : supports(idea, wanted),
    );
    const candidates = matching.length ? matching : base;
    const recent = ordered.slice(-2);
    const diversityScore = (idea: Idea) =>
      score(idea) -
      recent.filter((item) => item.topic === idea.topic).length * 30 -
      recent.filter(
        (item) => storyForIdea(item.id)?.id === storyForIdea(idea.id)?.id,
      ).length *
        10;
    const picked = [...candidates].sort(
      (a, b) => diversityScore(b) - diversityScore(a),
    )[0];
    ordered.push(picked);
    presentations.push(mixed ? primaryPresentation(picked) : wanted);
    pending.splice(pending.indexOf(picked), 1);
  }
  return ordered.map((idea, index) => {
    const story = storyForIdea(idea.id);
    return {
      presentation: presentations[index],
      idea,
      hook: idea.title,
      takeaway: idea.body.split(/(?<=[.!?])\s+/)[0],
      series: story?.title ?? "An idea worth keeping",
      position: story ? story.ideaIds.indexOf(idea.id) + 1 : 1,
      total: story?.ideaIds.length ?? 1,
      accent: feedAccents[idea.topic],
      reason: library.discovery.interests.includes(idea.topic)
        ? `Because you chose ${idea.topic.toLowerCase()}`
        : savedTopics.has(idea.topic)
          ? "Because you saved related ideas"
          : `Explore ${idea.topic.toLowerCase()}`,
      storyId: story?.id,
      source: story ? { label: story.author, url: story.sourceUrl } : undefined,
    };
  });
}
