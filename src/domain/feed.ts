import { ideas as bundledIdeas, ideaTopics, type Idea } from "./catalog.ts";
import type { Library } from "./library.ts";
import { findStory, storyForIdea as bundledStoryForIdea } from "./stories.ts";
import { activityForIdea } from "./activities.ts";
import { videosForIdea } from "./videos.ts";
import { discoverySourceForIdea } from "./discovery-controls.ts";
import type { DynamicCatalog } from "./dynamic-catalog.ts";
import {
  contentLanguageForIdea,
  discoveryLanguage,
  languageBase,
} from "./content-language.ts";

export const feedFormats = ["all", "read", "watch", "try"] as const;
export type FeedFormat = (typeof feedFormats)[number];

export type FeedSignalKind =
  | "unlearned"
  | "unseen"
  | "interest"
  | "saved-topic"
  | "topic-variety"
  | "source-variety"
  | "source-relaxed"
  | "tie-break";
export interface FeedSignal {
  kind: FeedSignalKind;
  label: string;
}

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
  /** Only the ranking signals that really applied when this card was picked. */
  signals: readonly FeedSignal[];
  storyId?: string;
  source?: { label: string; url: string };
}
export const feedTopics = ideaTopics;

/**
 * The card a reader continues a source from: its earliest unlearned card. A
 * saved place in that source is deliberately ignored, and nothing is written.
 */
export function firstUnlearnedInSource(
  library: Library,
  storyId: string,
  catalog?: DynamicCatalog,
): { ideaId: string; allLearned: boolean } | undefined {
  const story = catalog ? catalog.findStory(storyId) : findStory(storyId);
  if (!story) return undefined;
  const unlearned = story.ideaIds.find((id) => !library.readIds.includes(id));
  return {
    ideaId: unlearned ?? story.ideaIds[0],
    allLearned: unlearned === undefined,
  };
}
/**
 * What counts as one source for the adjacency rule. A story is one source; an
 * idea with no story is its own, so two standalone cards never share a source.
 */
function sourceIdentity(idea: Idea, catalog?: DynamicCatalog): string {
  return discoverySourceForIdea(idea.id, catalog)!.key;
}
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
  options: {
    topic?: string;
    seed?: number;
    format?: FeedFormat;
    deviceLanguage?: string;
  } = {},
  catalog?: DynamicCatalog,
): readonly FeedEntry[] {
  const ideas = catalog?.ideas ?? bundledIdeas;
  const storyForIdea = catalog ? catalog.storyForIdea : bundledStoryForIdea;
  const preferredLanguage =
    options.deviceLanguage !== undefined
      ? discoveryLanguage(
          ideas.map((idea) => idea.id),
          options.deviceLanguage,
          catalog,
        )
      : undefined;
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
  const preference = (idea: Idea) =>
    (library.discovery.seenIds.includes(idea.id) ? 0 : 100) +
    (library.discovery.interests.includes(idea.topic) ? 20 : 0) +
    (savedTopics.has(idea.topic) ? 5 : 0) +
    (idea.id.startsWith("discovery-") ? 3 : 0);
  const score = (idea: Idea) => preference(idea) + rotation(idea.id);
  const pending = ideas.filter(
    (idea) =>
      (!options.topic ||
        options.topic === "All" ||
        idea.topic === options.topic) &&
      (preferredLanguage === undefined ||
        languageBase(contentLanguageForIdea(idea.id, catalog)) ===
          preferredLanguage) &&
      !library.preferences.hiddenTopics.includes(idea.topic) &&
      !library.discovery.hiddenSourceKeys.includes(
        sourceIdentity(idea, catalog),
      ) &&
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
  const signalsByPosition: FeedSignal[][] = [];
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
    const outside = fresh.filter(
      (idea) => !library.discovery.interests.includes(idea.topic),
    );
    const cadence =
      library.discovery.explorationPreset === "wide"
        ? 2
        : library.discovery.explorationPreset === "balanced"
          ? 5
          : 0;
    const requestOutside =
      library.discovery.interests.length > 0 &&
      cadence > 0 &&
      (ordered.length + 1) % cadence === 0;
    const requested = requestOutside ? outside : interested;
    // Cohort priority precedes the preset; source and format stay inside its pool.
    const base = requested.length ? requested : fresh;
    // Adjacent cards differ in source while the cohort offers another source.
    const previous = ordered[ordered.length - 1];
    const otherSource = previous
      ? base.filter(
          (idea) =>
            sourceIdentity(idea, catalog) !== sourceIdentity(previous, catalog),
        )
      : base;
    const sourceRelaxed = previous !== undefined && otherSource.length === 0;
    const sourced = sourceRelaxed ? base : otherSource;
    const wanted =
      options.format && options.format !== "all"
        ? options.format
        : (["read", "watch", "try", "read", "read"] as const)[
            ordered.length % 5
          ];
    const matching = sourced.filter((idea) =>
      mixed ? primaryPresentation(idea) === wanted : supports(idea, wanted),
    );
    // Format cadence is a tie-break inside the source-varied cohort, so it may relax.
    const candidates = matching.length ? matching : sourced;
    const recent = ordered.slice(-2);
    const sameTopic = (idea: Idea) =>
      recent.filter((item) => item.topic === idea.topic).length;
    const sameStory = (idea: Idea) =>
      recent.filter(
        (item) =>
          sourceIdentity(item, catalog) === sourceIdentity(idea, catalog),
      ).length;
    const penalty = (idea: Idea) => sameTopic(idea) * 30 + sameStory(idea) * 10;
    const diversityScore = (idea: Idea) =>
      score(idea) - sameTopic(idea) * 30 - sameStory(idea) * 10;
    const picked = [...candidates].sort(
      (a, b) => diversityScore(b) - diversityScore(a),
    )[0];
    // Equal before the session rotation means the rotation settled the order.
    const tied = candidates.some(
      (other) =>
        other !== picked &&
        preference(other) - penalty(other) ===
          preference(picked) - penalty(picked),
    );
    const sourceStory = storyForIdea(picked.id);
    const signals: FeedSignal[] = [];
    if (!library.readIds.includes(picked.id))
      signals.push({
        kind: "unlearned",
        label: "Not marked learned yet",
      });
    if (!library.discovery.seenIds.includes(picked.id))
      signals.push({
        kind: "unseen",
        label: "Not shown in an earlier session",
      });
    if (library.discovery.interests.includes(picked.topic))
      signals.push({
        kind: "interest",
        label: `Matches your chosen interest: ${picked.topic}`,
      });
    if (savedTopics.has(picked.topic))
      signals.push({
        kind: "saved-topic",
        label: `Shares a topic with ideas you saved: ${picked.topic}`,
      });
    if (recent.length && sameTopic(picked) === 0)
      signals.push({
        kind: "topic-variety",
        label: "Topic differs from the two cards before it",
      });
    if (
      recent.length &&
      sourceStory &&
      recent.every((item) => storyForIdea(item.id)?.id !== sourceStory.id)
    )
      signals.push({
        kind: "source-variety",
        label: "Source differs from the two cards before it",
      });
    if (sourceRelaxed)
      signals.push({
        kind: "source-relaxed",
        label:
          "Only one source fits this step's priorities, so it repeats the card before",
      });
    if (tied)
      signals.push({
        kind: "tie-break",
        label: "Session order settled a tie with an equally ranked card",
      });
    ordered.push(picked);
    presentations.push(mixed ? primaryPresentation(picked) : wanted);
    signalsByPosition.push(signals);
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
      signals: signalsByPosition[index],
      storyId: story?.id,
      source: story ? { label: story.author, url: story.sourceUrl } : undefined,
    };
  });
}

/** Source kinds a reader can request. "all" is the session as it was built. */
export const feedSourceKinds = ["all", "book", "article", "original"] as const;
export type FeedSourceKind = (typeof feedSourceKinds)[number];

/**
 * Keeps only cards whose story is of the requested kind, in their existing
 * order. A subset never adds a card, so format, hidden topic, dismissed and
 * unseen rules that shaped the queue still hold.
 */
export function sourceKindOnly(
  queue: readonly FeedEntry[],
  kind: FeedSourceKind,
  catalog?: DynamicCatalog,
): readonly FeedEntry[] {
  if (kind === "all") return queue;
  return queue.filter(
    (entry) =>
      (catalog
        ? catalog.storyForIdea(entry.idea.id)
        : bundledStoryForIdea(entry.idea.id)
      )?.kind === kind,
  );
}

/**
 * Where a source-kind change lands. A card on show stays while it still
 * belongs. Otherwise the reader moves to the nearest card of the kind after it
 * in the frozen order, or else the nearest before it. Undefined when the kind
 * has no card left, so the reader meets a reset rather than a silent jump.
 */
export function kindLanding(
  deck: readonly FeedEntry[],
  kind: FeedSourceKind,
  activeId: string | null,
  catalog?: DynamicCatalog,
): string | undefined {
  const matching = sourceKindOnly(deck, kind, catalog);
  if (activeId === null) return matching[0]?.idea.id;
  if (matching.some((entry) => entry.idea.id === activeId)) return activeId;
  const at = deck.findIndex((entry) => entry.idea.id === activeId);
  const after = matching.find((entry) => deck.indexOf(entry) > at);
  return (after ?? matching[matching.length - 1])?.idea.id;
}

/** What a reader would meet in these cards, shown without revealing any title. */
export function summarizeMix(entries: readonly FeedEntry[]): {
  cards: number;
  presentations: Record<Exclude<FeedFormat, "all">, number>;
  topics: Record<string, number>;
} {
  const presentations = { read: 0, watch: 0, try: 0 };
  const topics: Record<string, number> = {};
  for (const entry of entries) {
    presentations[entry.presentation] += 1;
    topics[entry.idea.topic] = (topics[entry.idea.topic] ?? 0) + 1;
  }
  return { cards: entries.length, presentations, topics };
}

/**
 * Unseen-only for one frozen session: drops cards this session has already
 * shown. Seen is an exposure, never learning, so learned marks play no part.
 */
export function unseenOnly(
  queue: readonly FeedEntry[],
  seenIds: readonly string[],
): readonly FeedEntry[] {
  const seen = new Set(seenIds);
  return queue.filter((entry) => !seen.has(entry.idea.id));
}
