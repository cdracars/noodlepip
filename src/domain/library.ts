import { ideaIds } from "./catalog.ts";
import type { DynamicCatalog } from "./dynamic-catalog.ts";
import {
  parseExternalCardReferences,
  parsePackVersionReferences,
  parseRetiredCardReferences,
  type ExternalCardReference,
  type PackVersionReference,
  type RetiredCardReference,
} from "./pack-references.ts";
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
  personalIdeaLimit,
  type PersonalIdea,
} from "./personal-ideas.ts";

// Preserve every valid v6 canonical library while adding default fields.
export const schema10LibraryCharacters =
  540_736 +
  17 * 100 +
  18 * (ideaIds.size + personalIdeaLimit) +
  25 +
  20 +
  19 +
  142 +
  24 * personalIdeaLimit +
  1;
// Preserve a completely full v10 library, both unknown fields on every migrated
// review, and both maximum compact associations on each bundled card. Optional
// pack metadata shares this total budget; count limits do not bypass it.
export const maxLibraryCharacters =
  schema10LibraryCharacters +
  52 * (ideaIds.size + personalIdeaLimit) +
  202 * ideaIds.size +
  JSON.stringify({ externalCards: [], packVersions: [], retiredCards: [] })
    .length -
  1;
// Schema10: 142 units of discovery/reading defaults, 24 per private source null,
// and one extra digit in the version. Earlier raw/canonical ceilings stay fixed.
export interface Collection {
  id: string;
  name: string;
  description: string;
  ideaIds: string[];
}
export interface Library {
  version: 11;
  collections: Collection[];
  readIds: string[];
  reviews: Review[];
  personalIdeas: PersonalIdea[];
  discovery: DiscoveryState;
  learningEvents: LearningEvent[];
  preferences: LearningPreferences;
  externalCards: ExternalCardReference[];
  packVersions: PackVersionReference[];
  retiredCards: RetiredCardReference[];
}
export interface RevisionAssociation {
  readonly revision: number;
  readonly digest: string;
}
export function sameRevisionAssociation(
  first: RevisionAssociation | null,
  second: RevisionAssociation | null,
): boolean {
  return (
    first === second ||
    (first !== null &&
      second !== null &&
      first.revision === second.revision &&
      first.digest === second.digest)
  );
}
function parseRevisionAssociation(value: unknown): RevisionAssociation | null {
  if (value === null) return null;
  if (
    !record(value) ||
    Object.keys(value).sort().join(",") !== "digest,revision" ||
    typeof value.revision !== "number" ||
    !Number.isSafeInteger(value.revision) ||
    value.revision < 1 ||
    typeof value.digest !== "string" ||
    !/^[a-f0-9]{64}$/.test(value.digest)
  )
    throw new Error(
      "This library has an invalid editorial revision reference. Your stored data was kept.",
    );
  return { revision: value.revision, digest: value.digest };
}
export interface Review {
  ideaId: string;
  dueAt: number;
  lastReviewedAt: number | null;
  step: number;
  attempts: number;
  reflection: string;
  suspended: boolean;
  reflectionRevision: RevisionAssociation | null;
  assessmentRevision: RevisionAssociation | null;
}
export const newReview = (ideaId: string): Review => ({
  ideaId,
  dueAt: 0,
  lastReviewedAt: null,
  step: 0,
  attempts: 0,
  reflection: "",
  suspended: false,
  reflectionRevision: null,
  assessmentRevision: null,
});
export const emptyLibrary = (): Library => ({
  version: 11,
  collections: [
    { id: "pocket", name: "My pocket", description: "", ideaIds: [] },
  ],
  readIds: [],
  reviews: [],
  personalIdeas: [],
  discovery: emptyDiscovery(),
  learningEvents: [],
  preferences: defaultLearningPreferences(),
  externalCards: [],
  packVersions: [],
  retiredCards: [],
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
  if (record(value) && value.version === 6 && raw.length > 540_736)
    throw new Error("This legacy library is too large to open safely.");
  if (record(value) && value.version === 7 && raw.length > 546_799)
    throw new Error("This legacy library is too large to open safely.");
  if (record(value) && value.version === 8 && raw.length > 546_819)
    throw new Error("This legacy library is too large to open safely.");
  if (record(value) && value.version === 9 && raw.length > 547_288)
    throw new Error("This legacy library is too large to open safely.");
  if (
    record(value) &&
    value.version === 10 &&
    raw.length > schema10LibraryCharacters
  )
    throw new Error("This legacy library is too large to open safely.");
  if (
    !record(value) ||
    (value.version !== 1 &&
      value.version !== 2 &&
      value.version !== 3 &&
      value.version !== 4 &&
      value.version !== 5 &&
      value.version !== 6 &&
      value.version !== 7 &&
      value.version !== 8 &&
      value.version !== 9 &&
      value.version !== 10 &&
      value.version !== 11) ||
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
  if (
    value.version < 11 &&
    ["externalCards", "packVersions", "retiredCards"].some(
      (field) => field in value,
    )
  )
    throw new Error(
      "Pack references require library version 11. Your data was kept.",
    );
  const personalIdeas =
    value.version >= 3
      ? parsePersonalIdeas(value.personalIdeas, value.version)
      : [];
  const externalCards =
    value.version >= 11 ? parseExternalCardReferences(value.externalCards) : [];
  const packVersions =
    value.version >= 11 ? parsePackVersionReferences(value.packVersions) : [];
  const retiredCards =
    value.version >= 11 ? parseRetiredCardReferences(value.retiredCards) : [];
  const knownIds = new Set([
    ...ideaIds,
    ...personalIdeas.map((item) => item.id),
    ...externalCards.map((item) => item.id),
  ]);
  if (retiredCards.some((item) => !knownIds.has(item.ideaId)))
    throw new Error(
      "This library has an unknown retired reference. Your stored data was kept.",
    );
  if (value.version < 4 && "discovery" in value)
    throw new Error(
      "Discovery preferences require library version 4. Your data was kept.",
    );
  const discovery =
    value.version >= 4
      ? parseDiscovery(value.discovery, knownIds, value.version)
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
      ? parseLearningPreferences(
          value.preferences,
          value.version === 5
            ? 5
            : value.version === 6
              ? 6
              : value.version === 7
                ? 7
                : value.version === 8
                  ? 8
                  : value.version === 9
                    ? 9
                    : 10,
        )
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
      (value.version >= 7
        ? typeof item.description !== "string" || item.description.length > 500
        : "description" in item) ||
      !validIds(item.ideaIds, knownIds)
    )
      throw new Error(
        "This library contains an invalid collection. Your stored data was kept.",
      );
    collections.push({
      id: item.id,
      name: item.name,
      description: value.version >= 7 ? String(item.description) : "",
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
  if (
    value.version < 11 &&
    Array.isArray(value.reviews) &&
    value.reviews.some(
      (item) =>
        record(item) &&
        ("reflectionRevision" in item || "assessmentRevision" in item),
    )
  )
    throw new Error(
      "Editorial references require library version 11. Your data was kept.",
    );
  if (
    preferences.pinnedCollectionIds.some(
      (id) => id === "pocket" || !collections.some((item) => item.id === id),
    )
  )
    throw new Error(
      "This library has invalid pinned collections. Your stored data was kept.",
    );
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
        (value.version >= 7
          ? typeof item.suspended !== "boolean"
          : "suspended" in item) ||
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
        suspended: value.version >= 7 ? item.suspended === true : false,
        reflectionRevision:
          value.version >= 11
            ? parseRevisionAssociation(item.reflectionRevision)
            : null,
        assessmentRevision:
          value.version >= 11
            ? parseRevisionAssociation(item.assessmentRevision)
            : null,
      });
    }
    if (new Set(reviews.map((item) => item.ideaId)).size !== reviews.length)
      throw new Error("This library has duplicate review entries.");
  }
  if (
    reviews.some(
      (review) =>
        personalIdeas.some((idea) => idea.id === review.ideaId) &&
        (review.reflectionRevision !== null ||
          review.assessmentRevision !== null),
    )
  )
    throw new Error(
      "Private ideas cannot carry a public editorial revision. Your stored data was kept.",
    );
  const library: Library = {
    version: 11,
    collections,
    readIds: [...value.readIds],
    reviews,
    personalIdeas,
    discovery,
    learningEvents,
    preferences,
    externalCards,
    packVersions,
    retiredCards,
  };
  const beforeRevisions = {
    version: 10,
    collections,
    readIds: library.readIds,
    reviews: reviews.map(
      ({ reflectionRevision, assessmentRevision, ...review }) => {
        void reflectionRevision;
        void assessmentRevision;
        return review;
      },
    ),
    personalIdeas,
    discovery,
    learningEvents,
    preferences,
  };
  if (
    value.version < 11 &&
    JSON.stringify(beforeRevisions).length > schema10LibraryCharacters
  )
    throw new Error("This legacy library is too large to open safely.");
  const beforeLocalControls = {
    ...beforeRevisions,
    personalIdeas: personalIdeas.map((idea) => ({
      id: idea.id,
      originId: idea.originId,
      title: idea.title,
      body: idea.body,
      prompt: idea.prompt,
      topic: idea.topic,
      createdAt: idea.createdAt,
      updatedAt: idea.updatedAt,
    })),
    discovery: {
      onboardingDone: discovery.onboardingDone,
      interests: discovery.interests,
      dismissedIds: discovery.dismissedIds,
      seenIds: discovery.seenIds,
      resumeId: discovery.resumeId,
      storyPositions: discovery.storyPositions,
    },
  };
  if (value.version < 7) {
    const legacyCanonical = {
      ...beforeLocalControls,
      version: 6,
      collections: collections.map((item) => ({
        id: item.id,
        name: item.name,
        ideaIds: item.ideaIds,
      })),
      reviews: reviews.map((item) => ({
        ideaId: item.ideaId,
        dueAt: item.dueAt,
        lastReviewedAt: item.lastReviewedAt,
        step: item.step,
        attempts: item.attempts,
        reflection: item.reflection,
      })),
      preferences: {
        hiddenTopics: preferences.hiddenTopics,
        dailyGoal: preferences.dailyGoal,
        readerSize: preferences.readerSize,
        followAlongHighlight: preferences.followAlongHighlight,
      },
    };
    if (JSON.stringify(legacyCanonical).length > 540_736)
      throw new Error("This legacy library is too large to open safely.");
  }
  if (
    value.version === 7 &&
    JSON.stringify({
      ...beforeLocalControls,
      version: 7,
      preferences: {
        hiddenTopics: preferences.hiddenTopics,
        dailyGoal: preferences.dailyGoal,
        readerSize: preferences.readerSize,
        followAlongHighlight: preferences.followAlongHighlight,
        pinnedCollectionIds: preferences.pinnedCollectionIds,
      },
    }).length > 546_799
  )
    throw new Error("This legacy library is too large to open safely.");
  if (
    value.version === 8 &&
    JSON.stringify({
      ...beforeLocalControls,
      version: 8,
      preferences: {
        hiddenTopics: preferences.hiddenTopics,
        dailyGoal: preferences.dailyGoal,
        readerSize: preferences.readerSize,
        followAlongHighlight: preferences.followAlongHighlight,
        pinnedCollectionIds: preferences.pinnedCollectionIds,
        language: preferences.language,
      },
    }).length > 546_819
  )
    throw new Error("This legacy library is too large to open safely.");
  if (
    value.version === 9 &&
    JSON.stringify({
      ...beforeLocalControls,
      version: 9,
      preferences: {
        hiddenTopics: preferences.hiddenTopics,
        dailyGoal: preferences.dailyGoal,
        readerSize: preferences.readerSize,
        followAlongHighlight: preferences.followAlongHighlight,
        pinnedCollectionIds: preferences.pinnedCollectionIds,
        language: preferences.language,
        searchPresets: preferences.searchPresets,
      },
    }).length > 547_288
  )
    throw new Error("This legacy library is too large to open safely.");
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
    collections: [
      ...library.collections,
      { id, name: trimmed, description: "", ideaIds: [] },
    ],
  };
}
export function markRead(
  library: Library,
  id: string,
  catalog?: Pick<DynamicCatalog, "resolveCard">,
): Library {
  if (id.startsWith("pack:") && catalog?.resolveCard(id).status !== "available")
    throw new Error(
      "This pack card is unavailable. Your saved references were kept.",
    );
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
