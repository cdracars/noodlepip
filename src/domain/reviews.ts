import type { Library } from "./library.ts";
import type { Idea } from "./catalog.ts";
import {
  findIdea,
  isPersonalIdea,
  samePersonalContent,
} from "./personal-ideas.ts";

const day = 24 * 60 * 60 * 1000;
export const reviewIntervals = [1, 3, 7, 14, 30, 60, 120] as const;
export type Rating = "again" | "remembered";

export function dueReviews(library: Library, now: number) {
  return library.reviews
    .filter((item) => item.dueAt <= now)
    .sort((a, b) => a.dueAt - b.dueAt || a.ideaId.localeCompare(b.ideaId));
}
export function gradeReview(
  library: Library,
  ideaId: string,
  rating: Rating,
  reflection: string,
  now: number,
  expected?: Idea,
): Library {
  const idea = findIdea(library, ideaId);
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
          },
    ),
  };
}
