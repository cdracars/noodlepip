import { ideaTopics, type Idea } from "./catalog.ts";
import { markRead, type Library } from "./library.ts";
import { libraryHasIdea } from "./personal-ideas.ts";
import { findStory } from "./stories.ts";
import { learningEventLimit } from "./learning-history.ts";

export interface DiscoveryState {
  onboardingDone: boolean;
  interests: Idea["topic"][];
  dismissedIds: string[];
  seenIds: string[];
  resumeId: string | null;
  storyPositions: Record<string, string>;
}

export function emptyDiscovery(): DiscoveryState {
  return {
    onboardingDone: false,
    interests: [],
    dismissedIds: [],
    seenIds: [],
    resumeId: null,
    storyPositions: {},
  };
}

export function setInterests(
  library: Library,
  topics: readonly string[],
): Library {
  if (topics.some((value) => !topic(value)))
    throw new Error("Choose an available learning topic.");
  const interests = [...new Set(topics)].filter(topic);
  return {
    ...library,
    discovery: { ...library.discovery, onboardingDone: true, interests },
  };
}

function requireIdea(library: Library, id: string) {
  if (!libraryHasIdea(library, id))
    throw new Error("That idea could not be found.");
}

export function recordExposure(library: Library, id: string): Library {
  requireIdea(library, id);
  const seen = library.discovery.seenIds;
  if (seen.includes(id) && library.discovery.resumeId === id) return library;
  return {
    ...library,
    discovery: {
      ...library.discovery,
      seenIds: seen.includes(id) ? seen : [...seen, id],
      resumeId: id,
    },
  };
}

export function dismissIdea(library: Library, id: string): Library {
  requireIdea(library, id);
  return {
    ...library,
    discovery: {
      ...library.discovery,
      dismissedIds: library.discovery.dismissedIds.includes(id)
        ? library.discovery.dismissedIds
        : [...library.discovery.dismissedIds, id],
      resumeId:
        library.discovery.resumeId === id ? null : library.discovery.resumeId,
    },
  };
}

export function undoDismissIdea(library: Library, id: string): Library {
  requireIdea(library, id);
  return {
    ...library,
    discovery: {
      ...library.discovery,
      dismissedIds: library.discovery.dismissedIds.filter(
        (item) => item !== id,
      ),
    },
  };
}

export function resetDiscovery(library: Library): Library {
  return { ...library, discovery: emptyDiscovery() };
}

export function setStoryPosition(
  library: Library,
  id: string,
  ideaId: string,
): Library {
  requireIdea(library, ideaId);
  if (!storyId(id) || !findStory(id)?.ideaIds.includes(ideaId))
    throw new Error("That card does not belong to this story.");
  if (library.discovery.storyPositions[id] === ideaId) return library;
  return {
    ...library,
    discovery: {
      ...library.discovery,
      storyPositions: { ...library.discovery.storyPositions, [id]: ideaId },
    },
  };
}

export function learnIdea(library: Library, id: string, now: number): Library {
  requireIdea(library, id);
  if (!Number.isSafeInteger(now) || now < 0 || now > 8_639_999_913_600_000)
    throw new Error(
      "Your device clock could not be used for this learning event.",
    );
  if (library.reviews.some((review) => review.ideaId === id)) return library;
  const firstLearning = !library.readIds.includes(id);
  if (firstLearning && library.learningEvents.length >= learningEventLimit)
    throw new Error(
      "Dated learning history has reached its limit. Export a backup before adding more learning.",
    );
  const learned = markRead(library, id);
  return {
    ...learned,
    learningEvents: firstLearning
      ? [...learned.learningEvents, { ideaId: id, learnedAt: now }]
      : learned.learningEvents,
    reviews: learned.reviews.map((review) =>
      review.ideaId === id ? { ...review, dueAt: now + 86_400_000 } : review,
    ),
  };
}

export function mergeDiscovery(
  current: DiscoveryState,
  incoming: DiscoveryState,
  remap: ReadonlyMap<string, string> = new Map(),
): DiscoveryState {
  const mapId = (id: string) => remap.get(id) ?? id;
  const dismissedIds = [
    ...new Set([...current.dismissedIds, ...incoming.dismissedIds.map(mapId)]),
  ];
  const resumeId =
    [
      current.resumeId,
      incoming.resumeId === null ? null : mapId(incoming.resumeId),
    ].find((id) => id !== null && !dismissedIds.includes(id)) ?? null;
  return {
    onboardingDone: current.onboardingDone || incoming.onboardingDone,
    interests: [...new Set([...current.interests, ...incoming.interests])],
    dismissedIds,
    seenIds: [...new Set([...current.seenIds, ...incoming.seenIds.map(mapId)])],
    resumeId,
    storyPositions: {
      ...Object.fromEntries(
        Object.entries(incoming.storyPositions).map(([id, ideaId]) => [
          id,
          mapId(ideaId),
        ]),
      ),
      ...current.storyPositions,
    },
  };
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function topic(value: unknown): value is Idea["topic"] {
  return typeof value === "string" && ideaTopics.some((item) => item === value);
}
function ids(value: unknown, knownIds: ReadonlySet<string>): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= knownIds.size &&
    value.every((id: unknown) => typeof id === "string" && knownIds.has(id)) &&
    new Set(value).size === value.length
  );
}
function storyId(value: string): boolean {
  return /^[a-zA-Z0-9][a-zA-Z0-9-]{0,79}$/.test(value);
}

export function parseDiscovery(
  value: unknown,
  knownIds: ReadonlySet<string>,
): DiscoveryState {
  if (
    !record(value) ||
    typeof value.onboardingDone !== "boolean" ||
    !Array.isArray(value.interests) ||
    value.interests.length > ideaTopics.length ||
    !value.interests.every(topic) ||
    new Set(value.interests).size !== value.interests.length ||
    !ids(value.dismissedIds, knownIds) ||
    !ids(value.seenIds, knownIds) ||
    !(
      value.resumeId === null ||
      (typeof value.resumeId === "string" && knownIds.has(value.resumeId))
    ) ||
    !record(value.storyPositions)
  )
    throw new Error(
      "This library has invalid discovery preferences. Your data was kept.",
    );
  const positions = Object.entries(value.storyPositions).sort(([a], [b]) =>
    a.localeCompare(b),
  );
  if (
    positions.filter(([id]) => !findStory(id)).length > 1000 ||
    positions.some(
      ([id, ideaId]) =>
        !storyId(id) || typeof ideaId !== "string" || !knownIds.has(ideaId),
    )
  )
    throw new Error(
      "This library has invalid story positions. Your data was kept.",
    );
  const storyPositions: Record<string, string> = {};
  for (const [id, ideaId] of positions) {
    if (typeof ideaId === "string") storyPositions[id] = ideaId;
  }
  return {
    onboardingDone: value.onboardingDone,
    interests: [...value.interests],
    dismissedIds: [...value.dismissedIds],
    seenIds: [...value.seenIds],
    resumeId: value.resumeId,
    storyPositions,
  };
}
