import { ideaIds } from "./catalog.ts";
import {
  defaultLearningPreferences,
  parseLearningEvents,
  parseLearningPreferences,
  type LearningEvent,
  type LearningPreferences,
} from "./learning-history.ts";
import {
  emptyDiscovery,
  parseDiscovery,
  type DiscoveryState,
} from "./discovery.ts";
import {
  libraryHasIdea,
  parsePersonalIdeas,
  type PersonalIdea,
} from "./personal-ideas.ts";

// Preserve v5's 540,672-character boundary while adding room for the v6 boolean.
export const maxLibraryCharacters = 540_736;
export interface Collection {
  id: string;
  name: string;
  ideaIds: string[];
}
export interface Library {
  version: 6;
  collections: Collection[];
  readIds: string[];
  reviews: Review[];
  personalIdeas: PersonalIdea[];
  discovery: DiscoveryState;
  learningEvents: LearningEvent[];
  preferences: LearningPreferences;
}
export interface Review {
  ideaId: string;
  dueAt: number;
  lastReviewedAt: number | null;
  step: number;
  attempts: number;
  reflection: string;
}
export const newReview = (ideaId: string): Review => ({
  ideaId,
  dueAt: 0,
  lastReviewedAt: null,
  step: 0,
  attempts: 0,
  reflection: "",
});
export const emptyLibrary = (): Library => ({
  version: 6,
  collections: [{ id: "pocket", name: "My pocket", ideaIds: [] }],
  readIds: [],
  reviews: [],
  personalIdeas: [],
  discovery: emptyDiscovery(),
  learningEvents: [],
  preferences: defaultLearningPreferences(),
});

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function validIds(
  value: unknown,
  knownIds: ReadonlySet<string>,
): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= knownIds.size &&
    value.every((id: unknown) => typeof id === "string" && knownIds.has(id)) &&
    new Set(value).size === value.length
  );
}
export function parseLibrary(raw: string): Library {
  if (raw.length > maxLibraryCharacters)
    throw new Error("This library is too large to open safely.");
  const value: unknown = JSON.parse(raw);
  if (
    record(value) &&
    (value.version === 1 || value.version === 2) &&
    raw.length > 500_000
  )
    throw new Error("This legacy library is too large to open safely.");
  if (record(value) && value.version === 3 && raw.length > 512_000)
    throw new Error("This legacy library is too large to open safely.");
  if (record(value) && value.version === 4 && raw.length > 524_288)
    throw new Error("This legacy library is too large to open safely.");
  if (record(value) && value.version === 5 && raw.length > 540_672)
    throw new Error("This legacy library is too large to open safely.");
  if (
    !record(value) ||
    (value.version !== 1 &&
      value.version !== 2 &&
      value.version !== 3 &&
      value.version !== 4 &&
      value.version !== 5 &&
      value.version !== 6) ||
    !Array.isArray(value.collections) ||
    value.collections.length < 1 ||
    value.collections.length > 100
  )
    throw new Error(
      "This library format is not supported. Your stored data was kept.",
    );
  if (value.version < 3 && "personalIdeas" in value)
    throw new Error(
      "Personal ideas require library version 3. Your data was kept.",
    );
  const personalIdeas =
    value.version >= 3 ? parsePersonalIdeas(value.personalIdeas) : [];
  const knownIds = new Set([
    ...ideaIds,
    ...personalIdeas.map((item) => item.id),
  ]);
  if (value.version < 4 && "discovery" in value)
    throw new Error(
      "Discovery preferences require library version 4. Your data was kept.",
    );
  const discovery =
    value.version >= 4
      ? parseDiscovery(value.discovery, knownIds)
      : emptyDiscovery();
  if (!validIds(value.readIds, knownIds))
    throw new Error(
      "This library references an idea this app cannot find. Your data was kept.",
    );
  if (
    value.version < 5 &&
    ("learningEvents" in value || "preferences" in value)
  )
    throw new Error(
      "Dated learning and preferences require library version 5. Your data was kept.",
    );
  const learningEvents =
    value.version >= 5
      ? parseLearningEvents(value.learningEvents, value.readIds)
      : [];
  const preferences =
    value.version >= 5
      ? parseLearningPreferences(value.preferences, value.version === 5 ? 5 : 6)
      : defaultLearningPreferences();
  const collections: Collection[] = [];
  for (const item of value.collections) {
    if (
      !record(item) ||
      typeof item.id !== "string" ||
      !/^[a-zA-Z0-9-]{1,80}$/.test(item.id) ||
      typeof item.name !== "string" ||
      !item.name.trim() ||
      item.name.length > 40 ||
      !validIds(item.ideaIds, knownIds)
    )
      throw new Error(
        "This library contains an invalid collection. Your stored data was kept.",
      );
    collections.push({
      id: item.id,
      name: item.name,
      ideaIds: [...item.ideaIds],
    });
  }
  if (
    new Set(collections.map((item) => item.id)).size !== collections.length ||
    !collections.some((item) => item.id === "pocket")
  )
    throw new Error(
      "This library is missing its pocket or has duplicate collections.",
    );
  const reviews: Review[] = [];
  if (value.version === 1) {
    reviews.push(...value.readIds.map(newReview));
  } else {
    if (!Array.isArray(value.reviews) || value.reviews.length > knownIds.size)
      throw new Error("This library has an invalid review schedule.");
    for (const item of value.reviews) {
      if (
        !record(item) ||
        typeof item.ideaId !== "string" ||
        !value.readIds.includes(item.ideaId) ||
        !timestamp(item.dueAt) ||
        !(item.lastReviewedAt === null || timestamp(item.lastReviewedAt)) ||
        typeof item.step !== "number" ||
        !Number.isInteger(item.step) ||
        item.step < 0 ||
        item.step > 6 ||
        typeof item.attempts !== "number" ||
        !Number.isSafeInteger(item.attempts) ||
        item.attempts < 0 ||
        item.attempts > 1_000_000 ||
        typeof item.reflection !== "string" ||
        item.reflection.length > 4000 ||
        (item.attempts === 0) !== (item.lastReviewedAt === null) ||
        (item.lastReviewedAt !== null && item.dueAt <= item.lastReviewedAt)
      )
        throw new Error("This library has an invalid review entry.");
      reviews.push({
        ideaId: item.ideaId,
        dueAt: item.dueAt,
        lastReviewedAt: item.lastReviewedAt,
        step: item.step,
        attempts: item.attempts,
        reflection: item.reflection,
      });
    }
    if (new Set(reviews.map((item) => item.ideaId)).size !== reviews.length)
      throw new Error("This library has duplicate review entries.");
  }
  const library: Library = {
    version: 6,
    collections,
    readIds: [...value.readIds],
    reviews,
    personalIdeas,
    discovery,
    learningEvents,
    preferences,
  };
  if (JSON.stringify(library).length > maxLibraryCharacters)
    throw new Error(
      `Your library exceeds the ${maxLibraryCharacters.toLocaleString("en-US")}-character total limit. Shorten some text before saving or merging. Your data was kept.`,
    );
  return library;
}
function timestamp(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0 &&
    value <= 8_640_000_000_000_000
  );
}
export function toggleSaved(
  library: Library,
  ideaId: string,
  collectionId: string,
): Library {
  if (
    !libraryHasIdea(library, ideaId) ||
    !library.collections.some((item) => item.id === collectionId)
  )
    throw new Error("That idea or collection could not be found.");
  return {
    ...library,
    collections: library.collections.map((item) =>
      item.id !== collectionId
        ? item
        : {
            ...item,
            ideaIds: item.ideaIds.includes(ideaId)
              ? item.ideaIds.filter((id) => id !== ideaId)
              : [...item.ideaIds, ideaId],
          },
    ),
  };
}
export function addCollection(
  library: Library,
  name: string,
  id: string,
): Library {
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > 40)
    throw new Error("Use a collection name between 1 and 40 characters.");
  if (library.collections.length >= 100)
    throw new Error("You have reached the limit of 100 collections.");
  if (
    library.collections.some(
      (item) =>
        item.name.toLowerCase() === trimmed.toLowerCase() || item.id === id,
    )
  )
    throw new Error("That collection already exists.");
  return {
    ...library,
    collections: [...library.collections, { id, name: trimmed, ideaIds: [] }],
  };
}
export function markRead(library: Library, id: string): Library {
  if (!libraryHasIdea(library, id))
    throw new Error("That idea could not be found.");
  return {
    ...library,
    readIds: library.readIds.includes(id)
      ? library.readIds
      : [...library.readIds, id],
    reviews: library.reviews.some((item) => item.ideaId === id)
      ? library.reviews
      : [...library.reviews, newReview(id)],
  };
}
