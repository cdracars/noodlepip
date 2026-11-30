import { ideas, ideaTopics, type Idea } from "./catalog.ts";
import { markRead, type Library } from "./library.ts";
import { libraryHasIdea } from "./personal-ideas.ts";
import { findStory, stories, storyForIdea } from "./stories.ts";
import { learningEventLimit } from "./learning-history.ts";
import type { DynamicCatalog } from "./dynamic-catalog.ts";
import { validDiscoverySourceKey } from "./discovery-controls.ts";
import {
  decodeEditorialIdentity,
  encodeEditorialIdentity,
} from "./editorial-revisions.ts";

export interface DiscoveryState {
  onboardingDone: boolean;
  interests: Idea["topic"][];
  dismissedIds: string[];
  seenIds: string[];
  resumeId: string | null;
  storyPositions: Record<string, string>;
  explorationPreset: "focused" | "balanced" | "wide";
  hiddenSourceKeys: string[];
  storyPositionUpdatedAt: Record<string, number>;
}

export function emptyDiscovery(): DiscoveryState {
  return {
    onboardingDone: false,
    interests: [],
    dismissedIds: [],
    seenIds: [],
    resumeId: null,
    storyPositions: {},
    explorationPreset: "focused",
    hiddenSourceKeys: [],
    storyPositionUpdatedAt: {},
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
  now: number = Date.now(),
  catalog?: DynamicCatalog,
): Library {
  requireIdea(library, ideaId);
  const story = catalog ? catalog.findStory(id) : findStory(id);
  if (
    !story?.ideaIds.includes(ideaId) ||
    (ideaId.startsWith("pack:") &&
      catalog?.resolveCard(ideaId).status !== "available")
  )
    throw new Error("That card does not belong to this story.");
  if (library.discovery.storyPositions[id] === ideaId) return library;
  if (!Number.isSafeInteger(now) || now < 0 || now > 8_640_000_000_000_000)
    throw new Error(
      "Your device clock could not be used for this reading time.",
    );
  return {
    ...library,
    discovery: {
      ...library.discovery,
      storyPositions: { ...library.discovery.storyPositions, [id]: ideaId },
      storyPositionUpdatedAt: {
        ...library.discovery.storyPositionUpdatedAt,
        [id]: now,
      },
    },
  };
}

export function learnIdea(
  library: Library,
  id: string,
  now: number,
  catalog?: DynamicCatalog,
): Library {
  requireIdea(library, id);
  if (id.startsWith("pack:") && catalog?.resolveCard(id).status !== "available")
    throw new Error(
      "This pack card is unavailable. Your saved references were kept.",
    );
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
  const learned = markRead(library, id, catalog);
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
  const storyPositions = {
    ...Object.fromEntries(
      Object.entries(incoming.storyPositions).map(([id, ideaId]) => [
        id,
        mapId(ideaId),
      ]),
    ),
    ...current.storyPositions,
  };
  const storyPositionUpdatedAt: Record<string, number> = {};
  for (const id of Object.keys(storyPositions)) {
    const owner = Object.hasOwn(current.storyPositions, id)
      ? current
      : incoming;
    const time = owner.storyPositionUpdatedAt[id];
    if (time !== undefined) storyPositionUpdatedAt[id] = time;
  }
  return {
    onboardingDone: current.onboardingDone || incoming.onboardingDone,
    interests: [...new Set([...current.interests, ...incoming.interests])],
    dismissedIds,
    seenIds: [...new Set([...current.seenIds, ...incoming.seenIds.map(mapId)])],
    resumeId,
    storyPositions,
    explorationPreset: current.explorationPreset,
    hiddenSourceKeys: [
      ...new Set([
        ...current.hiddenSourceKeys,
        ...incoming.hiddenSourceKeys.map((key) =>
          key.startsWith("idea:") ? `idea:${mapId(key.slice(5))}` : key,
        ),
      ]),
    ].sort(),
    storyPositionUpdatedAt,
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

function portableStoryPosition(
  id: string,
  ideaId: string,
  version: number,
): boolean {
  if (!id.startsWith("pack:"))
    return storyId(id) && !ideaId.startsWith("pack:");
  if (version < 11 || !ideaId.startsWith("pack:")) return false;
  try {
    const story = decodeEditorialIdentity(id, "story");
    const card = decodeEditorialIdentity(ideaId, "card");
    return (
      story.kind === "story" &&
      card.kind === "card" &&
      story.packId !== "noodlepip-starter" &&
      story.packId === card.packId &&
      encodeEditorialIdentity(story) === id &&
      encodeEditorialIdentity(card) === ideaId
    );
  } catch {
    return false;
  }
}

export function parseDiscovery(
  value: unknown,
  knownIds: ReadonlySet<string>,
  version = 10,
): DiscoveryState {
  if (
    version < 10 &&
    record(value) &&
    ["explorationPreset", "hiddenSourceKeys", "storyPositionUpdatedAt"].some(
      (key) => key in value,
    )
  )
    throw new Error(
      "These discovery controls require library version 10. Your stored data was kept.",
    );
  const sourceCount =
    stories.length + ideas.filter((idea) => !storyForIdea(idea.id)).length;
  if (
    !record(value) ||
    (version >= 10 &&
      ((value.explorationPreset !== "focused" &&
        value.explorationPreset !== "balanced" &&
        value.explorationPreset !== "wide") ||
        !Array.isArray(value.hiddenSourceKeys) ||
        value.hiddenSourceKeys.length > sourceCount + 1000 ||
        value.hiddenSourceKeys.some(
          (key: unknown) =>
            typeof key !== "string" || !validDiscoverySourceKey(key, version),
        ) ||
        new Set(value.hiddenSourceKeys).size !==
          value.hiddenSourceKeys.length ||
        !record(value.storyPositionUpdatedAt))) ||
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
        typeof ideaId !== "string" ||
        !knownIds.has(ideaId) ||
        !portableStoryPosition(id, ideaId, version),
    )
  )
    throw new Error(
      "This library has invalid story positions. Your data was kept.",
    );
  const storyPositions: Record<string, string> = {};
  for (const [id, ideaId] of positions) {
    if (typeof ideaId === "string") storyPositions[id] = ideaId;
  }
  const times =
    version >= 10 && record(value.storyPositionUpdatedAt)
      ? Object.entries(value.storyPositionUpdatedAt)
      : [];
  if (
    times.some(
      ([id, time]) =>
        !Object.hasOwn(storyPositions, id) ||
        typeof time !== "number" ||
        !Number.isSafeInteger(time) ||
        time < 0 ||
        time > 8_640_000_000_000_000,
    )
  )
    throw new Error(
      "This library has invalid story position times. Your stored data was kept.",
    );
  const storyPositionUpdatedAt: Record<string, number> = {};
  for (const [id, time] of times.sort(([a], [b]) =>
    a < b ? -1 : a > b ? 1 : 0,
  )) {
    if (typeof time === "number") storyPositionUpdatedAt[id] = time;
  }
  return {
    onboardingDone: value.onboardingDone,
    interests: [...value.interests],
    dismissedIds: [...value.dismissedIds],
    seenIds: [...value.seenIds],
    resumeId: value.resumeId,
    storyPositions,
    explorationPreset:
      version >= 10 && value.explorationPreset === "balanced"
        ? "balanced"
        : version >= 10 && value.explorationPreset === "wide"
          ? "wide"
          : "focused",
    hiddenSourceKeys:
      version >= 10 && Array.isArray(value.hiddenSourceKeys)
        ? [...value.hiddenSourceKeys].sort()
        : [],
    storyPositionUpdatedAt,
  };
}
