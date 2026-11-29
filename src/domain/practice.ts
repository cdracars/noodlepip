import { learnIdea } from "./discovery.ts";
import type { Library } from "./library.ts";

/** Call only after an explicit learning action, never as a quiz side effect. */
export function learnPracticedIdeas(
  library: Library,
  ideaIds: readonly string[],
  now: number,
): Library {
  return [...new Set(ideaIds)].reduce(
    (state, id) => learnIdea(state, id, now),
    library,
  );
}
