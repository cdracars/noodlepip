import type { Idea } from "./catalog.ts";
import {
  sameRevisionAssociation,
  type Library,
  type RevisionAssociation,
} from "./library.ts";
import {
  findIdea,
  isPersonalIdea,
  samePersonalContent,
  type PersonalIdea,
} from "./personal-ideas.ts";
import type { LibraryStore } from "./storage.ts";
import type { DynamicCatalog } from "./dynamic-catalog.ts";

/** Same limit as recall reflections; measured in UTF-16 code units, never truncated. */
export const maxReflectionCharacters = 4000;

/** What the reflection editor displayed when it opened. Saves must match it. */
export interface ReflectionPin {
  readonly ideaId: string;
  readonly idea: Idea | PersonalIdea;
  readonly reflection: string;
  readonly reflectionRevision: RevisionAssociation | null;
  readonly displayedRevision: RevisionAssociation | null;
}

export interface SavedReflectionLink {
  readonly ideaId: string;
  readonly title: string;
}

/** Saved, non-blank reflections in review order. Bodies are deliberately not included. */
export function savedReflectionLinks(library: Library): SavedReflectionLink[] {
  const links: SavedReflectionLink[] = [];
  for (const review of library.reviews) {
    if (review.reflection.trim() === "") continue;
    const idea = findIdea(library, review.ideaId);
    if (idea) links.push({ ideaId: review.ideaId, title: idea.title });
  }
  return links;
}

export function pinReflectionEdit(
  library: Library,
  ideaId: string,
  catalog?: DynamicCatalog,
): ReflectionPin {
  const idea = findIdea(library, ideaId, catalog);
  const review = library.reviews.find((item) => item.ideaId === ideaId);
  if (!idea || !review || review.reflection.trim() === "")
    throw new Error("There is no saved reflection for this idea.");
  const reference = catalog?.cardContext(ideaId)?.reference;
  return {
    ideaId,
    idea: { ...idea },
    reflection: review.reflection,
    reflectionRevision: review.reflectionRevision
      ? { ...review.reflectionRevision }
      : null,
    displayedRevision: reference
      ? { revision: reference.revision, digest: reference.digest }
      : null,
  };
}

/** The message to show while a draft is over the limit, or null when it can be saved. */
export function reflectionDraftError(draft: string): string | null {
  return draft.length > maxReflectionCharacters
    ? "Keep your reflection under 4,000 characters. Your full draft is still here."
    : null;
}

function sameIdea(
  current: Idea | PersonalIdea,
  pinned: Idea | PersonalIdea,
): boolean {
  if (isPersonalIdea(current) !== isPersonalIdea(pinned)) return false;
  if (
    isPersonalIdea(current) &&
    isPersonalIdea(pinned) &&
    current.originId !== pinned.originId
  )
    return false;
  return samePersonalContent(current, pinned);
}

/**
 * Pure rule. Changes only the saved reflection of the pinned idea; schedule,
 * attempts, read state and learning history are carried over untouched. Returns
 * the same library object when the trimmed text already matches.
 */
export function saveReflectionEdit(
  library: Library,
  pin: ReflectionPin,
  draft: string,
  catalog?: DynamicCatalog,
): Library {
  const overLimit = reflectionDraftError(draft);
  if (overLimit) throw new Error(overLimit);
  const current = findIdea(library, pin.ideaId, catalog);
  const reference = catalog?.cardContext(pin.ideaId)?.reference;
  const currentRevision = reference
    ? { revision: reference.revision, digest: reference.digest }
    : null;
  if (
    pin.displayedRevision !== null &&
    !sameRevisionAssociation(pin.displayedRevision, currentRevision)
  )
    throw new Error(
      "This verified content revision changed or is unavailable. Your reflection draft is still here.",
    );
  if (!current || !sameIdea(current, pin.idea))
    throw new Error(
      "This idea changed since you opened it. Your draft is still here; copy it before reopening the latest version.",
    );
  const review = library.reviews.find((item) => item.ideaId === pin.ideaId);
  if (
    !review ||
    review.reflection !== pin.reflection ||
    !sameRevisionAssociation(review.reflectionRevision, pin.reflectionRevision)
  )
    throw new Error(
      "This saved reflection changed in another window. Your draft is still here; copy it before reopening the latest version.",
    );
  const reflection = draft.trim();
  if (reflection === review.reflection) return library;
  return {
    ...library,
    reviews: library.reviews.map((item) =>
      item.ideaId === pin.ideaId ? { ...item, reflection } : item,
    ),
  };
}

/**
 * Every explicit Save reaches the store's persisted-byte guard; canonical
 * unchanged text performs no adapter write. An adapter may
 * persist before throwing; physical bytes must then be reconciled by reloading.
 */
export async function saveReflectionEditToStore(
  store: LibraryStore,
  pin: ReflectionPin,
  draft: string,
  getCatalog?: () => DynamicCatalog | undefined,
): Promise<"saved" | "unchanged"> {
  const snapshot = store.getSnapshot();
  if (snapshot.phase !== "ready")
    throw new Error("Open your library before making changes.");
  let result: "saved" | "unchanged" = "unchanged";
  await store.update((library) => {
    const candidate = saveReflectionEdit(library, pin, draft, getCatalog?.());
    result = candidate === library ? "unchanged" : "saved";
    return candidate;
  });
  return result;
}
