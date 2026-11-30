import { countWords } from "./catalog-search.ts";
import { buildFeed, type FeedEntry } from "./feed.ts";
import type { Library } from "./library.ts";

/** Body-only approximation, never an elapsed-time or learning measurement. */
export function estimateReadingMinutes(body: string): number {
  return Math.max(1, Math.ceil(countWords(body) / 200));
}

export interface ReadingPlan {
  entries: readonly { entry: FeedEntry; minutes: number }[];
  minutes: number;
  overBudgetFirst: { entry: FeedEntry; minutes: number } | null;
}

/** Fit Read cards in their existing eligible, unlearned feed order. */
export function buildReadingPlan(library: Library): ReadingPlan {
  const budget = library.preferences.readingMinutes;
  const eligible = buildFeed(library, { format: "read", seed: 0 }).filter(
    (entry) => !library.readIds.includes(entry.idea.id),
  );
  return planReadQueue(eligible, budget);
}

/** Budget an already ordered Read queue without creating learning or timing. */
export function planReadQueue(
  eligible: readonly FeedEntry[],
  budget: number,
): ReadingPlan {
  const entries: { entry: FeedEntry; minutes: number }[] = [];
  let minutes = 0;
  for (const entry of eligible) {
    const estimate = estimateReadingMinutes(entry.idea.body);
    if (minutes + estimate <= budget) {
      entries.push({ entry, minutes: estimate });
      minutes += estimate;
    }
  }
  const first = eligible[0];
  return {
    entries,
    minutes,
    overBudgetFirst:
      entries.length === 0 && first
        ? { entry: first, minutes: estimateReadingMinutes(first.idea.body) }
        : null,
  };
}
