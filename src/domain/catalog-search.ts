import type { Idea } from "./catalog.ts";
import type { Library } from "./library.ts";
import { allIdeas, isPersonalIdea } from "./personal-ideas.ts";
import { stories, storyForIdea, type Story } from "./stories.ts";
import { videosForIdea } from "./videos.ts";
import { activityForIdea } from "./activities.ts";

export type MatchField = "title" | "source" | "author" | "topic" | "body";
export type SearchKind = "all" | Story["kind"] | "personal";
export interface CatalogSearchOptions {
  query?: string;
  topic?: string;
  kind?: SearchKind;
  savedOnly?: boolean;
  learning?: "all" | "learned" | "unlearned";
  availability?: "all" | "watch" | "try";
  sort?: "relevance" | "title" | "shortest";
  includeHidden?: boolean;
}
export interface SearchMatch {
  idea: Idea;
  story?: Story;
  matchedIn: readonly MatchField[];
  words: number;
  hasWatch: boolean;
  hasTry: boolean;
}
export interface StorySearchMatch {
  story: Story;
  cards: readonly Idea[];
  matchedCard?: Idea;
}

/** Normalize user queries and searchable text with the same Unicode rules. */
export function normalizeSearch(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLocaleLowerCase("en")
    .trim()
    .replace(/\s+/gu, " ");
}

export function searchCatalog(
  library: Library,
  options: CatalogSearchOptions = {},
): { ideas: SearchMatch[]; stories: StorySearchMatch[] } {
  const query = normalizeSearch(options.query ?? "");
  const tokens = query.split(" ").filter(Boolean);
  const catalog = allIdeas(library);
  const saved = new Set(
    library.collections.flatMap((collection) => collection.ideaIds),
  );
  const matches: SearchMatch[] = catalog.flatMap((idea) => {
    if (
      !options.includeHidden &&
      library.preferences.hiddenTopics.includes(idea.topic)
    )
      return [];
    const personal = isPersonalIdea(idea);
    const story = personal ? undefined : storyForIdea(idea.id);
    const kind = personal ? "personal" : (story?.kind ?? "original");
    const hasWatch = videosForIdea(idea.id).length > 0;
    const hasTry = Boolean(activityForIdea(idea.id));
    if (
      options.topic &&
      options.topic !== "All ideas" &&
      options.topic !== idea.topic
    )
      return [];
    if (options.kind && options.kind !== "all" && options.kind !== kind)
      return [];
    if (options.savedOnly && !saved.has(idea.id)) return [];
    if (options.learning === "learned" && !library.readIds.includes(idea.id))
      return [];
    if (options.learning === "unlearned" && library.readIds.includes(idea.id))
      return [];
    if (options.availability === "watch" && !hasWatch) return [];
    if (options.availability === "try" && !hasTry) return [];
    const fields: Record<MatchField, string> = {
      title: idea.title,
      source: story ? `${story.title} ${story.subtitle} ${story.summary}` : "",
      author: story?.author ?? "",
      topic: idea.topic,
      body: idea.body,
    };
    const normalized = Object.entries(fields).map(
      ([field, text]) => [field as MatchField, normalizeSearch(text)] as const,
    );
    const combined = normalized.map(([, text]) => text).join(" ");
    if (!tokens.every((token) => combined.includes(token))) return [];
    return [
      {
        idea,
        story,
        matchedIn: tokens.length
          ? normalized
              .filter(([, text]) =>
                tokens.some((token) => text.includes(token)),
              )
              .map(([field]) => field)
          : [],
        words: idea.body.trim().split(/\s+/u).length,
        hasWatch,
        hasTry,
      },
    ];
  });
  const titleOrder = (
    a: { title: string; id: string },
    b: { title: string; id: string },
  ) =>
    normalizeSearch(a.title).localeCompare(normalizeSearch(b.title), "en") ||
    a.id.localeCompare(b.id, "en");
  const relevance = (match: SearchMatch) =>
    match.matchedIn.reduce(
      (score, field) =>
        score +
        { title: 100, author: 70, source: 60, topic: 30, body: 10 }[field],
      0,
    );
  matches.sort((a, b) =>
    options.sort === "title"
      ? titleOrder(a.idea, b.idea)
      : options.sort === "shortest"
        ? a.words - b.words || titleOrder(a.idea, b.idea)
        : relevance(b) - relevance(a) ||
          (query ? titleOrder(a.idea, b.idea) : 0),
  );
  const storyMatches = stories.flatMap((story) => {
    const candidates = matches.filter((match) => match.story?.id === story.id);
    if (candidates.length === 0) return [];
    const own = normalizeSearch(
      `${story.title} ${story.subtitle} ${story.author} ${story.topic} ${story.summary}`,
    );
    return [
      {
        story,
        cards: story.ideaIds.flatMap((id) =>
          catalog.filter((idea) => idea.id === id),
        ),
        matchedCard:
          (tokens.length && !tokens.every((token) => own.includes(token))) ||
          options.savedOnly ||
          (options.learning && options.learning !== "all") ||
          (options.availability && options.availability !== "all")
            ? candidates[0].idea
            : undefined,
      },
    ];
  });
  storyMatches.sort((a, b) =>
    options.sort === "title"
      ? titleOrder(a.story, b.story)
      : options.sort === "shortest"
        ? a.cards.reduce(
            (sum, card) => sum + card.body.trim().split(/\s+/u).length,
            0,
          ) -
            b.cards.reduce(
              (sum, card) => sum + card.body.trim().split(/\s+/u).length,
              0,
            ) || titleOrder(a.story, b.story)
        : matches.findIndex((match) => match.story?.id === a.story.id) -
          matches.findIndex((match) => match.story?.id === b.story.id),
  );
  return { ideas: matches, stories: storyMatches };
}
