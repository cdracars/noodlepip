import { ideas, ideaTopics, type Idea } from "./catalog.ts";
import type { Library } from "./library.ts";
import { storyForIdea } from "./stories.ts";

export interface FeedEntry {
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
  options: { topic?: string; seed?: number } = {},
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
      !library.discovery.dismissedIds.includes(idea.id),
  );
  const ordered: Idea[] = [];
  while (pending.length) {
    const unseen = pending.filter(
      (idea) => !library.discovery.seenIds.includes(idea.id),
    );
    const candidates = unseen.length ? unseen : pending;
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
    pending.splice(pending.indexOf(picked), 1);
  }
  return ordered.map((idea) => {
    const story = storyForIdea(idea.id);
    return {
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
