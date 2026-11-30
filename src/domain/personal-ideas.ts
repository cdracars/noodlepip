import { ideas, ideaIds, ideaTopics, type Idea } from "./catalog.ts";
import type { Library } from "./library.ts";
import {
  parseSourceAttachment,
  type SourceAttachment,
} from "./personal-source.ts";

export interface PersonalIdea extends Idea {
  originId: string;
  createdAt: number;
  updatedAt: number;
  sourceAttachment: SourceAttachment | null;
}
export type PersonalIdeaInput = Pick<
  Idea,
  "title" | "body" | "prompt" | "topic"
> & { sourceAttachment?: SourceAttachment | null };
export const personalIdeaLimit = 100;
const defaultPrompt = "What is the key idea, and where could you use it?";
function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function validId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length <= 80 &&
    /^personal-[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(value) &&
    !ideaIds.has(value)
  );
}
function timestamp(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0 &&
    value <= 8_640_000_000_000_000
  );
}
function validText(value: unknown, max: number): value is string {
  return (
    typeof value === "string" &&
    !!value.trim() &&
    value.length <= max &&
    !/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(
      value,
    )
  );
}
function validTopic(value: unknown): value is Idea["topic"] {
  return (
    typeof value === "string" && ideaTopics.some((topic) => topic === value)
  );
}
export function parsePersonalIdeas(
  value: unknown,
  version = 10,
): PersonalIdea[] {
  if (!Array.isArray(value) || value.length > personalIdeaLimit)
    throw new Error(
      "A library can contain up to 100 personal ideas. Your data was kept.",
    );
  const parsed: PersonalIdea[] = [];
  for (const item of value) {
    if (version < 10 && record(item) && "sourceAttachment" in item)
      throw new Error(
        "Personal source attachments require library version 10. Your stored data was kept.",
      );
    if (
      !record(item) ||
      (version >= 10 && !Object.hasOwn(item, "sourceAttachment")) ||
      !validId(item.id) ||
      !validId(item.originId) ||
      !validText(item.title, 120) ||
      !validText(item.body, 6000) ||
      !validText(item.prompt, 500) ||
      !validTopic(item.topic) ||
      !timestamp(item.createdAt) ||
      !timestamp(item.updatedAt) ||
      item.updatedAt < item.createdAt
    )
      throw new Error(
        "This library has an invalid personal idea. Your data was kept.",
      );
    parsed.push({
      id: item.id,
      originId: item.originId,
      title: item.title,
      body: item.body,
      prompt: item.prompt,
      topic: item.topic,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
      sourceAttachment:
        version >= 10 ? parseSourceAttachment(item.sourceAttachment) : null,
    });
  }
  if (new Set(parsed.map((item) => item.id)).size !== parsed.length)
    throw new Error("This library has duplicate personal idea IDs.");
  return parsed;
}
export function samePersonalWriting(
  first: Pick<Idea, "title" | "body" | "prompt" | "topic">,
  second: Pick<Idea, "title" | "body" | "prompt" | "topic">,
): boolean {
  return (
    first.title === second.title &&
    first.body === second.body &&
    first.prompt === second.prompt &&
    first.topic === second.topic
  );
}
export function samePersonalContent(first: Idea, second: Idea): boolean {
  if (!samePersonalWriting(first, second)) return false;
  const a =
    "sourceAttachment" in first
      ? parseSourceAttachment(first.sourceAttachment)
      : null;
  const b =
    "sourceAttachment" in second
      ? parseSourceAttachment(second.sourceAttachment)
      : null;
  return a === null || b === null
    ? a === b
    : a.url === b.url && a.label === b.label;
}
export function allIdeas(
  library: Library,
  editorialIdeas: readonly Idea[] = ideas,
): readonly (Idea | PersonalIdea)[] {
  return [...editorialIdeas, ...library.personalIdeas];
}
export function findIdea(
  library: Library,
  id: string,
  editorial?: { findIdea: (id: string) => Idea | undefined },
): Idea | PersonalIdea | undefined {
  return (
    (editorial
      ? editorial.findIdea(id)
      : ideas.find((item) => item.id === id)) ??
    library.personalIdeas.find((item) => item.id === id)
  );
}
export function libraryHasIdea(library: Library, id: string): boolean {
  return (
    ideaIds.has(id) ||
    library.personalIdeas.some((item) => item.id === id) ||
    library.externalCards.some((item) => item.id === id)
  );
}
export function isPersonalIdea(
  idea: Idea | PersonalIdea,
): idea is PersonalIdea {
  return "originId" in idea;
}
export function makePersonalId(): string {
  return `personal-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12) || "0"}`;
}

export function savePersonalIdea(
  library: Library,
  input: PersonalIdeaInput,
  id: string,
  now: number,
  expected: PersonalIdea | null,
): Library {
  if (!validId(id) || !timestamp(now))
    throw new Error("Could not identify this idea. Please reopen the editor.");
  const title = input.title.trim();
  const body = input.body.trim();
  const prompt = input.prompt.trim() || defaultPrompt;
  if (
    !validText(title, 120) ||
    !validText(body, 6000) ||
    !validText(prompt, 500) ||
    !validTopic(input.topic)
  )
    throw new Error(
      "Use a title up to 120 characters, a non-empty idea up to 6,000, and a recall prompt up to 500.",
    );
  const existing = library.personalIdeas.find((item) => item.id === id);
  if (
    expected === null &&
    (existing || library.personalIdeas.some((item) => item.originId === id))
  )
    throw new Error(
      "That idea ID is already in use. Reopen a new editor to try again.",
    );
  if (
    expected !== null &&
    (!existing ||
      expected.id !== id ||
      expected.originId !== existing.originId ||
      expected.createdAt !== existing.createdAt ||
      expected.updatedAt !== existing.updatedAt ||
      !samePersonalContent(expected, existing))
  )
    throw new Error(
      "This idea changed since you opened it. Your draft is still here; copy it before reopening the latest version.",
    );
  if (!existing && library.personalIdeas.length >= personalIdeaLimit)
    throw new Error("You have reached the limit of 100 personal ideas.");
  const writingChanged =
    !existing ||
    !samePersonalWriting(existing, { title, body, prompt, topic: input.topic });
  const updatedAt = existing
    ? writingChanged
      ? Math.max(now, existing.updatedAt + 1)
      : existing.updatedAt
    : now;
  if (!timestamp(updatedAt))
    throw new Error("The saved edit time cannot be advanced safely.");
  const entry: PersonalIdea = {
    id,
    originId: existing?.originId ?? id,
    title,
    body,
    prompt,
    topic: input.topic,
    createdAt: existing?.createdAt ?? now,
    updatedAt,
    sourceAttachment:
      input.sourceAttachment === undefined
        ? existing?.sourceAttachment
          ? { ...existing.sourceAttachment }
          : null
        : parseSourceAttachment(input.sourceAttachment),
  };
  if (existing && samePersonalContent(existing, entry)) return library;
  return {
    ...library,
    personalIdeas: existing
      ? library.personalIdeas.map((item) => (item.id === id ? entry : item))
      : [...library.personalIdeas, entry],
    collections: existing
      ? library.collections
      : library.collections.map((item) =>
          item.id === "pocket"
            ? { ...item, ideaIds: [...item.ideaIds, id] }
            : item,
        ),
    reviews:
      existing && !writingChanged
        ? library.reviews
        : library.reviews.map((item) =>
            item.ideaId === id
              ? {
                  ...item,
                  dueAt: item.attempts === 0 ? item.dueAt : 0,
                  lastReviewedAt: null,
                  step: 0,
                  attempts: 0,
                }
              : item,
          ),
  };
}

/** Removes writing and its private learning references; saved copies in other collections are references, not duplicates. */
export function removePersonalIdea(library: Library, id: string): Library {
  if (!library.personalIdeas.some((idea) => idea.id === id))
    throw new Error("That personal idea could not be found.");
  return {
    ...library,
    personalIdeas: library.personalIdeas.filter((idea) => idea.id !== id),
    collections: library.collections.map((collection) => ({
      ...collection,
      ideaIds: collection.ideaIds.filter((ideaId) => ideaId !== id),
    })),
    readIds: library.readIds.filter((ideaId) => ideaId !== id),
    reviews: library.reviews.filter((review) => review.ideaId !== id),
    learningEvents: library.learningEvents.filter(
      (event) => event.ideaId !== id,
    ),
    discovery: {
      ...library.discovery,
      dismissedIds: library.discovery.dismissedIds.filter(
        (ideaId) => ideaId !== id,
      ),
      seenIds: library.discovery.seenIds.filter((ideaId) => ideaId !== id),
      resumeId:
        library.discovery.resumeId === id ? null : library.discovery.resumeId,
      storyPositions: Object.fromEntries(
        Object.entries(library.discovery.storyPositions).filter(
          ([, ideaId]) => ideaId !== id,
        ),
      ),
      storyPositionUpdatedAt: Object.fromEntries(
        Object.entries(library.discovery.storyPositionUpdatedAt).filter(
          ([storyId]) => library.discovery.storyPositions[storyId] !== id,
        ),
      ),
    },
  };
}

export function mergePersonalIdeas(
  current: readonly PersonalIdea[],
  incoming: readonly PersonalIdea[],
) {
  const personalIdeas = current.map((item) => ({
    ...item,
    sourceAttachment: item.sourceAttachment
      ? { ...item.sourceAttachment }
      : null,
  }));
  const reserved = new Set(
    [...current, ...incoming].flatMap((item) => [item.id, item.originId]),
  );
  const remap = new Map<string, string>();
  const claimed = new Set<string>();
  // Reserve exact identities before content matching, so converged variants keep separate histories.
  for (const item of incoming) {
    const exact = personalIdeas.find(
      (entry) =>
        entry.id === item.id &&
        entry.originId === item.originId &&
        samePersonalContent(entry, item),
    );
    if (exact) {
      remap.set(item.id, exact.id);
      claimed.add(exact.id);
      exact.updatedAt = Math.max(exact.updatedAt, item.updatedAt);
    }
  }
  let suffix = 1;
  for (const item of incoming) {
    if (remap.has(item.id)) continue;
    const identical = personalIdeas.find(
      (existing) =>
        !claimed.has(existing.id) &&
        existing.originId === item.originId &&
        samePersonalContent(existing, item),
    );
    if (identical) {
      identical.updatedAt = Math.max(identical.updatedAt, item.updatedAt);
      remap.set(item.id, identical.id);
      claimed.add(identical.id);
      continue;
    }
    if (personalIdeas.length >= personalIdeaLimit)
      throw new Error(
        "Merging would exceed 100 personal ideas. No data was changed.",
      );
    let id = item.id;
    if (personalIdeas.some((existing) => existing.id === id)) {
      do {
        id = `personal-import-${suffix++}`;
      } while (reserved.has(id));
    }
    reserved.add(id);
    personalIdeas.push({
      ...item,
      id,
      sourceAttachment: item.sourceAttachment
        ? { ...item.sourceAttachment }
        : null,
    });
    remap.set(item.id, id);
    claimed.add(id);
  }
  return { personalIdeas, remap };
}
