import { ideas as bundledIdeas, ideaTopics, type Idea } from "./catalog.ts";
import type { Library } from "./library.ts";
import { allIdeas, isPersonalIdea } from "./personal-ideas.ts";
import { stories, storyForIdea, type Story } from "./stories.ts";
import { videosForIdea } from "./videos.ts";
import { activityForIdea } from "./activities.ts";
import { contentLanguageForIdea, languageBase } from "./content-language.ts";
import type { DynamicCatalog } from "./dynamic-catalog.ts";

export type MatchField = "title" | "source" | "author" | "topic" | "body";
export type SearchKind = "all" | Story["kind"] | "personal";
export interface CatalogSearchOptions {
  query?: string;
  topic?: string;
  kind?: SearchKind;
  savedOnly?: boolean;
  learning?: "all" | "learned" | "unlearned";
  availability?: "all" | "watch" | "try";
  length?: "all" | LengthBand;
  sort?: "relevance" | "title" | "shortest" | "oldest" | "newest";
  includeHidden?: boolean;
}
export type LengthBand = "short" | "medium" | "long";
export interface LengthBandRange {
  band: LengthBand;
  label: string;
  min: number;
  max: number;
}
export interface SearchExcerpt {
  prefix: string;
  match: string;
  suffix: string;
  text: string;
}
export interface SourceIdeaGroup {
  sourceId: string;
  sourceTitle: string;
  sourceAuthor?: string;
  story?: Story;
  isPersonal: boolean;
  ideas: SearchMatch[];
}
export interface SearchMatch {
  idea: Idea;
  story?: Story;
  matchedIn: readonly MatchField[];
  words: number;
  hasWatch: boolean;
  hasTry: boolean;
  excerpt?: SearchExcerpt;
}
export interface StorySearchMatch {
  story: Story;
  cards: readonly Idea[];
  matchedCard?: Idea;
}

/** The one word counter for card length, match words and shortest-first sorting. */
export function countWords(body: string): number {
  return body.trim().split(/\s+/u).length;
}

/**
 * Cut points measured from bundled bodies, with open outer ranges so private
 * writing is covered even when shorter or longer than every bundled card.
 */
function measureLengthBands(bodies: readonly string[]): LengthBandRange[] {
  const counts = bodies.map(countWords).sort((a, b) => a - b);
  const at = (share: number) => counts[Math.floor((counts.length - 1) * share)];
  const shortMax = at(1 / 3);
  const mediumMax = at(2 / 3);
  const min = 1;
  const max = Number.POSITIVE_INFINITY;
  return [
    {
      band: "short",
      label: `Short · ${min}–${shortMax} words`,
      min,
      max: shortMax,
    },
    {
      band: "medium",
      label: `Medium · ${shortMax + 1}–${mediumMax} words`,
      min: shortMax + 1,
      max: mediumMax,
    },
    {
      band: "long",
      label: `Long · ${mediumMax + 1}+ words`,
      min: mediumMax + 1,
      max,
    },
  ];
}

/** Visible card-length ranges, measured once from the bundled catalog. */
export const cardLengthBands: readonly LengthBandRange[] = measureLengthBands(
  bundledIdeas.map((idea) => idea.body),
);

/** Normalize user queries and searchable text with the same Unicode rules. */
export function normalizeSearch(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLocaleLowerCase("en")
    .trim()
    .replace(/\s+/gu, " ");
}

export type SearchFieldName = "author" | "title" | "source";
export interface SearchClause {
  text: string;
  phrase: boolean;
  negated: boolean;
  field?: SearchFieldName;
}
type FieldTexts = Partial<Record<MatchField, string>>;

const quoteMarks = new Set(['"', "“", "”"]);
const searchFieldNames = new Set<string>(["author", "title", "source"]);

/** A field prefix such as `author:` applies only when a value follows it directly. */
function fieldPrefixAt(
  query: string,
  index: number,
): { field: SearchFieldName; start: number } | undefined {
  const colon = query.indexOf(":", index);
  if (colon === -1) return undefined;
  const name = query.slice(index, colon);
  if (!searchFieldNames.has(name)) return undefined;
  if (colon + 1 >= query.length || query.charAt(colon + 1) === " ")
    return undefined;
  return { field: name as SearchFieldName, start: colon + 1 };
}

function nextQuote(query: string, from: number): number {
  for (let index = from; index < query.length; index += 1)
    if (quoteMarks.has(query.charAt(index))) return index;
  return -1;
}

export interface SearchSyntaxError {
  code: "unclosed-quote";
  message: string;
  index: number;
}
export interface ParsedSearchQuery {
  clauses: SearchClause[];
  error?: SearchSyntaxError;
}

/** Split a normalized query into ordinary terms and quoted exact phrases. */
export function parseSearchQuery(query: string): ParsedSearchQuery {
  const clauses: SearchClause[] = [];
  let index = 0;
  while (index < query.length) {
    if (query.charAt(index) === " ") {
      index += 1;
      continue;
    }
    // A minus sign excludes only when a term follows it directly; "-" alone stays literal.
    const negated =
      query.charAt(index) === "-" &&
      index + 1 < query.length &&
      query.charAt(index + 1) !== " ";
    if (negated) index += 1;
    const prefix = fieldPrefixAt(query, index);
    const field = prefix?.field;
    if (prefix) index = prefix.start;
    if (quoteMarks.has(query.charAt(index))) {
      const close = nextQuote(query, index + 1);
      if (close === -1)
        return {
          clauses: [],
          error: {
            code: "unclosed-quote",
            index,
            message:
              "Add a closing quotation mark to search for an exact phrase, or delete the opening one. Your search is still here.",
          },
        };
      const text = query.slice(index + 1, close).trim();
      if (text) clauses.push({ text, phrase: true, negated, field });
      index = close + 1;
    } else {
      const space = query.indexOf(" ", index);
      const end = space === -1 ? query.length : space;
      clauses.push({
        text: query.slice(index, end),
        phrase: false,
        negated,
        field,
      });
      index = end;
    }
  }
  return { clauses };
}

/**
 * A field clause reads only its field. A phrase must be contiguous inside one
 * field; an ordinary term may sit anywhere in the joined searchable text.
 */
function clauseMatches(clause: SearchClause, fields: FieldTexts): boolean {
  const texts = clause.field
    ? [fields[clause.field] ?? ""]
    : Object.values(fields).filter((text) => text !== undefined);
  return clause.phrase
    ? texts.some((text) => text.includes(clause.text))
    : texts.join(" ").includes(clause.text);
}

export function extractBodyExcerpt(
  body: string,
  clauses: readonly SearchClause[],
): SearchExcerpt | undefined {
  const eligible = clauses.filter((clause) => !clause.negated && !clause.field);
  if (eligible.length === 0) return undefined;

  if (eligible.length > 1) {
    const combined = eligible.map((c) => c.text).join(" ");
    const span = findMatchSpanInBody(body, combined);
    if (span) {
      return extractSentenceAround(body, span.start, span.end);
    }
  }

  for (const clause of eligible) {
    const term = clause.text;
    const matchSpan = findMatchSpanInBody(body, term);
    if (matchSpan) {
      return extractSentenceAround(body, matchSpan.start, matchSpan.end);
    }
  }
  return undefined;
}

function findMatchSpanInBody(
  body: string,
  term: string,
): { start: number; end: number } | undefined {
  const normTerm = normalizeSearch(term);
  if (!normTerm) return undefined;
  const position = normalizeSearch(body).indexOf(normTerm);
  if (position < 0) return undefined;
  // Map every normalized UTF-16 unit to its complete original code point.
  // Combining marks extend the preceding point; whitespace runs share one span.
  const spans: { start: number; end: number }[] = [];
  let offset = 0;
  let previousSpace = false;
  for (const point of body) {
    const start = offset;
    offset += point.length;
    const normalized = point
      .normalize("NFKD")
      .replace(/\p{M}/gu, "")
      .toLocaleLowerCase("en");
    if (!normalized) {
      const previousStart = spans[spans.length - 1]?.start;
      for (
        let index = spans.length - 1;
        index >= 0 && spans[index].start === previousStart;
        index--
      )
        spans[index].end = offset;
      continue;
    }
    for (let unit = 0; unit < normalized.length; unit++) {
      const space = /\s/u.test(normalized[unit]);
      if (space && (!spans.length || previousSpace)) {
        if (spans.length) spans[spans.length - 1].end = offset;
      } else spans.push({ start, end: offset });
      previousSpace = space;
    }
  }
  const first = spans[position];
  const last = spans[position + normTerm.length - 1];
  return first && last ? { start: first.start, end: last.end } : undefined;
}

function extractSentenceAround(
  body: string,
  matchStart: number,
  matchEnd: number,
): SearchExcerpt {
  let sentStart = 0;
  for (let i = matchStart - 1; i >= 0; i--) {
    if (/[.!?]/u.test(body[i])) {
      if (i + 1 < body.length && /\s/u.test(body[i + 1])) {
        sentStart = i + 2;
        while (sentStart < matchStart && /\s/u.test(body[sentStart])) {
          sentStart++;
        }
        break;
      }
    }
  }

  let sentEnd = body.length;
  for (let i = matchEnd; i < body.length; i++) {
    if (/[.!?]/u.test(body[i])) {
      sentEnd = i + 1;
      break;
    }
  }

  // Keep short sentences intact; bound punctuation-free or very long sentences.
  // Cuts are UTF-16 safe and explicit ellipses distinguish omitted source context.
  function safeEnd(index: number) {
    return index > 0 &&
      index < body.length &&
      /[\uDC00-\uDFFF]/u.test(body[index]) &&
      /[\uD800-\uDBFF]/u.test(body[index - 1])
      ? index - 1
      : index;
  }
  const boundedMatchEnd = safeEnd(Math.min(matchEnd, matchStart + 160));
  const rawLeft = Math.max(sentStart, matchStart - 60);
  const left = safeEnd(rawLeft) === rawLeft ? rawLeft : rawLeft + 1;
  const right =
    boundedMatchEnd < matchEnd
      ? boundedMatchEnd
      : safeEnd(Math.min(sentEnd, boundedMatchEnd + 60));
  const prefix =
    (left > sentStart ? "\u2026" : "") + body.slice(left, matchStart);
  const match = body.slice(matchStart, boundedMatchEnd);
  const suffix =
    body.slice(boundedMatchEnd, right) + (right < sentEnd ? "\u2026" : "");
  const text = prefix + match + suffix;
  return { prefix, match, suffix, text };
}

export function groupMatchesBySource(
  matches: readonly SearchMatch[],
): SourceIdeaGroup[] {
  const groups: SourceIdeaGroup[] = [];
  const sourceMap = new Map<string, SourceIdeaGroup>();
  let personalGroup: SourceIdeaGroup | undefined;

  for (const match of matches) {
    if (isPersonalIdea(match.idea)) {
      if (!personalGroup) {
        personalGroup = {
          sourceId: "personal",
          sourceTitle: "Your private writing",
          isPersonal: true,
          ideas: [],
        };
      }
      personalGroup.ideas.push(match);
    } else {
      const sourceId = match.story?.id ?? "other";
      let group = sourceMap.get(sourceId);
      if (!group) {
        group = {
          sourceId,
          sourceTitle: match.story?.title ?? "Other ideas",
          sourceAuthor: match.story?.author,
          story: match.story,
          isPersonal: false,
          ideas: [],
        };
        sourceMap.set(sourceId, group);
        groups.push(group);
      }
      group.ideas.push(match);
    }
  }

  if (personalGroup) {
    groups.push(personalGroup);
  }

  return groups;
}

export interface CatalogSearchResult {
  ideas: SearchMatch[];
  stories: StorySearchMatch[];
  syntaxError?: SearchSyntaxError;
  /** Explains a query that has exclusions but no positive terms. */
  description?: string;
  /** Nearby bundled title/topic spelling suggestions when no ideas match. */
  suggestions?: readonly string[];
}

const bundledSpellingCandidates: readonly string[] = (() => {
  const set = new Set<string>();
  for (const topic of ideaTopics) {
    set.add(topic);
  }
  for (const idea of bundledIdeas) {
    set.add(idea.title);
    const words = idea.title.match(/[\p{L}\p{N}'-]+/gu) ?? [];
    for (const word of words) {
      if (word.length >= 4) {
        set.add(word);
      }
    }
  }
  return Array.from(set);
})();

export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  let prevRow = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const currRow = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      currRow[j] = Math.min(
        currRow[j - 1] + 1,
        prevRow[j] + 1,
        prevRow[j - 1] + cost,
      );
    }
    prevRow = currRow;
  }
  return prevRow[b.length];
}

export function suggestCatalogSpelling(query: string): string[] {
  // Keep paste/query drafts intact, but never run quadratic correction work on them.
  if (query.length > 256) return [];
  const normQuery = normalizeSearch(query);
  if (!normQuery || normQuery.length < 3 || normQuery.length > 128) return [];

  const maxDistance = normQuery.length <= 4 ? 1 : normQuery.length <= 7 ? 2 : 3;

  interface ScoredCandidate {
    candidate: string;
    distance: number;
    isTopic: boolean;
  }

  const scored: ScoredCandidate[] = [];
  const seenNorm = new Set<string>();

  for (const candidate of bundledSpellingCandidates) {
    const normCand = normalizeSearch(candidate);
    if (normCand === normQuery || seenNorm.has(normCand)) continue;
    if (Math.abs(normCand.length - normQuery.length) > maxDistance) continue;

    const distance = levenshteinDistance(normQuery, normCand);
    if (distance <= maxDistance) {
      seenNorm.add(normCand);
      scored.push({
        candidate,
        distance,
        isTopic: ideaTopics.includes(candidate as (typeof ideaTopics)[number]),
      });
    }
  }

  scored.sort((a, b) => {
    if (a.distance !== b.distance) return a.distance - b.distance;
    if (a.isTopic !== b.isTopic) return a.isTopic ? -1 : 1;
    return a.candidate.localeCompare(b.candidate, "en");
  });

  return scored.slice(0, 3).map((item) => item.candidate);
}

export function searchCatalog(
  library: Library,
  options: CatalogSearchOptions & { language?: string } = {},
  content?: Pick<DynamicCatalog, "ideas" | "stories" | "storyForIdea"> &
    Partial<Pick<DynamicCatalog, "cardContext">>,
): CatalogSearchResult {
  const query = normalizeSearch(options.query ?? "");
  const parsed = parseSearchQuery(query);
  if (parsed.error)
    return { ideas: [], stories: [], syntaxError: parsed.error };
  const clauses = parsed.clauses.filter((clause) => !clause.negated);
  const exclusions = parsed.clauses.filter((clause) => clause.negated);
  const description =
    clauses.length === 0 && exclusions.length > 0
      ? `Showing ideas without ${exclusions
          .map((clause) =>
            clause.field
              ? `“${clause.text}” in ${clause.field}`
              : `“${clause.text}”`,
          )
          .join(" and ")}.`
      : undefined;
  const lengthRange =
    options.length && options.length !== "all"
      ? cardLengthBands.find((range) => range.band === options.length)
      : undefined;
  const catalog = allIdeas(library, content?.ideas);
  const saved = new Set(
    library.collections.flatMap((collection) => collection.ideaIds),
  );
  const matches: SearchMatch[] = catalog.flatMap((idea) => {
    if (
      !options.includeHidden &&
      library.preferences.hiddenTopics.includes(idea.topic)
    )
      return [];
    if (
      options.language &&
      options.language !== "all" &&
      languageBase(contentLanguageForIdea(idea.id, content)) !==
        languageBase(options.language)
    )
      return [];
    const personal = isPersonalIdea(idea);
    const story = personal
      ? undefined
      : content
        ? content.storyForIdea(idea.id)
        : storyForIdea(idea.id);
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
    const words = countWords(idea.body);
    if (lengthRange && (words < lengthRange.min || words > lengthRange.max))
      return [];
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
    const texts: FieldTexts = Object.fromEntries(normalized);
    if (!clauses.every((clause) => clauseMatches(clause, texts))) return [];
    if (exclusions.some((clause) => clauseMatches(clause, texts))) return [];
    const excerpt = clauses.length
      ? extractBodyExcerpt(idea.body, clauses)
      : undefined;
    return [
      {
        idea,
        story,
        matchedIn: clauses.length
          ? normalized
              .filter(([field]) =>
                clauses.some((clause) =>
                  clauseMatches(clause, { [field]: texts[field] }),
                ),
              )
              .map(([field]) => field)
          : [],
        words,
        hasWatch,
        hasTry,
        excerpt,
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
  const sourceYearOrder = (a?: Story, b?: Story) => {
    const left = a?.publicationYear;
    const right = b?.publicationYear;
    if (left === undefined) return right === undefined ? 0 : 1;
    if (right === undefined) return -1;
    return options.sort === "newest" ? right - left : left - right;
  };
  const sortingByYear = options.sort === "oldest" || options.sort === "newest";
  matches.sort((a, b) =>
    sortingByYear
      ? sourceYearOrder(a.story, b.story) || titleOrder(a.idea, b.idea)
      : options.sort === "title"
        ? titleOrder(a.idea, b.idea)
        : options.sort === "shortest"
          ? a.words - b.words || titleOrder(a.idea, b.idea)
          : relevance(b) - relevance(a) ||
            (query ? titleOrder(a.idea, b.idea) : 0),
  );
  const storyMatches = (content?.stories ?? stories).flatMap((story) => {
    const candidates = matches.filter((match) => match.story?.id === story.id);
    if (candidates.length === 0) return [];
    const own: FieldTexts = {
      title: normalizeSearch(story.title),
      source: normalizeSearch(
        `${story.title} ${story.subtitle} ${story.summary}`,
      ),
      author: normalizeSearch(story.author),
      topic: normalizeSearch(story.topic),
    };
    return [
      {
        story,
        cards: story.ideaIds.flatMap((id) =>
          catalog.filter((idea) => idea.id === id),
        ),
        matchedCard:
          (clauses.length &&
            !clauses.every((clause) => clauseMatches(clause, own))) ||
          options.savedOnly ||
          exclusions.length > 0 ||
          (options.length && options.length !== "all") ||
          (options.learning && options.learning !== "all") ||
          (options.availability && options.availability !== "all")
            ? candidates[0].idea
            : undefined,
      },
    ];
  });
  storyMatches.sort((a, b) =>
    sortingByYear
      ? sourceYearOrder(a.story, b.story) || titleOrder(a.story, b.story)
      : options.sort === "title"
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
  const suggestions =
    matches.length === 0 && query.length > 0
      ? suggestCatalogSpelling(query)
      : undefined;
  return { ideas: matches, stories: storyMatches, description, suggestions };
}
