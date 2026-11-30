import {
  sameRevisionAssociation,
  type Library,
  type Review,
  type RevisionAssociation,
} from "./library.ts";
import type { DynamicCatalog } from "./dynamic-catalog.ts";
import { ideaIds, type Idea } from "./catalog.ts";
import {
  findIdea,
  isPersonalIdea,
  samePersonalContent,
} from "./personal-ideas.ts";

const day = 24 * 60 * 60 * 1000;
export const reviewIntervals = [1, 3, 7, 14, 30, 60, 120] as const;
export type Rating = "again" | "remembered";

export function setReviewSuspended(
  library: Library,
  ideaId: string,
  suspended: boolean,
  now: number,
): Library {
  if (
    typeof suspended !== "boolean" ||
    !Number.isSafeInteger(now) ||
    now < 0 ||
    now > 8_640_000_000_000_000
  )
    throw new Error("Your device clock or pause choice could not be used.");
  const current = library.reviews.find((item) => item.ideaId === ideaId);
  if (!current)
    throw new Error("Read this idea before changing its recall schedule.");
  if (current.suspended === suspended) return library;
  return {
    ...library,
    reviews: library.reviews.map((item) =>
      item.ideaId === ideaId
        ? {
            ...item,
            suspended,
            dueAt: suspended ? item.dueAt : Math.max(item.dueAt, now),
          }
        : item,
    ),
  };
}

export function dueReviews(
  library: Library,
  now: number,
  collectionId?: string,
  skippedIds: readonly string[] = [],
  catalog?: DynamicCatalog,
) {
  const members =
    collectionId === undefined
      ? null
      : new Set(
          library.collections.find((item) => item.id === collectionId)
            ?.ideaIds ?? [],
        );
  const skipped = new Set(skippedIds);
  return library.reviews
    .filter(
      (item) =>
        !item.suspended &&
        (library.personalIdeas.some((idea) => idea.id === item.ideaId) ||
          (catalog
            ? catalog.resolveCard(item.ideaId).status === "available"
            : ideaIds.has(item.ideaId))) &&
        item.dueAt <= now &&
        (!members || members.has(item.ideaId)) &&
        !skipped.has(item.ideaId),
    )
    .sort((a, b) => a.dueAt - b.dueAt || a.ideaId.localeCompare(b.ideaId));
}

/** A session-only limit on how many saved assessments one recall session offers. */
export type SessionCap = 5 | 10 | "all";

/**
 * Limit a session's due queue without touching any schedule. Only saved
 * assessments consume the cap: skipped ideas stay due and failed saves never
 * reach this count.
 */
export function limitSessionQueue(
  queue: readonly Review[],
  cap: SessionCap,
  savedThisSession: number,
): Review[] {
  if (cap === "all") return [...queue];
  return queue.slice(0, Math.max(0, cap - savedThisSession));
}

export function gradeReview(
  library: Library,
  ideaId: string,
  rating: Rating,
  reflection: string,
  now: number,
  expected?: Idea,
  collectionId?: string,
  expectedReview?: Readonly<Review>,
  catalog?: DynamicCatalog,
  expectedEditorial?: RevisionAssociation | null,
): Library {
  if (
    collectionId !== undefined &&
    !library.collections
      .find((item) => item.id === collectionId)
      ?.ideaIds.includes(ideaId)
  )
    throw new Error(
      "This idea is no longer in the selected collection. Your recall draft is still here.",
    );
  const idea = findIdea(library, ideaId, catalog);
  if (
    !idea ||
    (isPersonalIdea(idea) &&
      (!expected ||
        !isPersonalIdea(expected) ||
        expected.originId !== idea.originId)) ||
    (expected &&
      (expected.id !== ideaId || !samePersonalContent(idea, expected)))
  )
    throw new Error(
      "This idea changed since you opened it. Your recall draft is still here; copy it before loading the latest version.",
    );
  if (!Number.isSafeInteger(now) || now < 0 || now > 8_639_989_632_000_000)
    throw new Error("Your device clock could not be used for this review.");
  if (rating !== "again" && rating !== "remembered")
    throw new Error("Choose a review rating.");
  const current = library.reviews.find((item) => item.ideaId === ideaId);
  if (!current) throw new Error("Read this idea before reviewing it.");
  const reference = catalog?.cardContext(ideaId)?.reference;
  const currentEditorial = reference
    ? { revision: reference.revision, digest: reference.digest }
    : null;
  if (
    !currentEditorial &&
    (current.assessmentRevision || current.reflectionRevision)
  )
    throw new Error(
      "Verify the current editorial context before assessing this recorded revision. Your draft is still here.",
    );
  if (
    expectedEditorial !== undefined &&
    !sameRevisionAssociation(expectedEditorial, currentEditorial)
  )
    throw new Error(
      "This content revision changed. Your recall draft is still here; reopen the current card before assessing it.",
    );
  if (current.suspended)
    throw new Error("This idea is paused. Resume recall before assessing it.");
  if (
    expectedReview &&
    (current.ideaId !== expectedReview.ideaId ||
      current.step !== expectedReview.step ||
      current.dueAt !== expectedReview.dueAt ||
      current.attempts !== expectedReview.attempts ||
      current.lastReviewedAt !== expectedReview.lastReviewedAt ||
      current.suspended !== expectedReview.suspended ||
      current.reflection !== expectedReview.reflection ||
      !sameRevisionAssociation(
        current.reflectionRevision,
        expectedReview.reflectionRevision,
      ) ||
      !sameRevisionAssociation(
        current.assessmentRevision,
        expectedReview.assessmentRevision,
      ))
  )
    throw new Error(
      "This review schedule changed. Your draft is still here; check the refreshed preview before assessing again.",
    );
  if (current.dueAt > now)
    throw new Error("This idea is already scheduled for later.");
  if (reflection.length > 4000)
    throw new Error("Keep your reflection under 4,000 characters.");
  const days = rating === "again" ? 1 : reviewIntervals[current.step];
  return {
    ...library,
    reviews: library.reviews.map((item) =>
      item.ideaId !== ideaId
        ? item
        : {
            ...item,
            step:
              rating === "again"
                ? 0
                : Math.min(item.step + 1, reviewIntervals.length - 1),
            attempts: item.attempts + 1,
            lastReviewedAt: now,
            dueAt: now + days * day,
            reflection: reflection.trim() || item.reflection,
            assessmentRevision: currentEditorial,
            reflectionRevision:
              reflection.trim() && reflection.trim() !== item.reflection
                ? currentEditorial
                : item.reflectionRevision,
          },
    ),
  };
}

/** Evaluate the actual grading rule on an immutable copy, without saving a grade. */
export function previewReviewDueAt(
  library: Library,
  ideaId: string,
  rating: Rating,
  now: number,
  expected?: Idea,
  catalog?: DynamicCatalog,
  expectedEditorial?: RevisionAssociation | null,
): number {
  return gradeReview(
    library,
    ideaId,
    rating,
    "",
    now,
    expected,
    undefined,
    undefined,
    catalog,
    expectedEditorial,
  ).reviews.find((item) => item.ideaId === ideaId)!.dueAt;
}
