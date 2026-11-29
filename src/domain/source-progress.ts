import type { Library } from "./library.ts";
import type { Story } from "./stories.ts";

/** Explicit learning and saving are separate from the reader's last place. */
export function sourceProgress(story: Story, library: Library) {
  const savedIds = new Set(
    library.collections.flatMap((collection) => collection.ideaIds),
  );
  const position = library.discovery.storyPositions[story.id];
  return {
    total: story.ideaIds.length,
    learned: story.ideaIds.filter((id) => library.readIds.includes(id)).length,
    saved: story.ideaIds.filter((id) => savedIds.has(id)).length,
    resumeIdeaId: story.ideaIds.includes(position) ? position : null,
  };
}

/** Saves the deck atomically; it never toggles an already saved card off. */
export function saveStoryToPocket(library: Library, story: Story): Library {
  const pocket = library.collections.find(
    (collection) => collection.id === "pocket",
  );
  if (!pocket)
    throw new Error("Your pocket could not be found. Reload your library.");
  const missing = story.ideaIds.filter((id) => !pocket.ideaIds.includes(id));
  if (missing.length === 0) return library;
  return {
    ...library,
    collections: library.collections.map((collection) =>
      collection.id === "pocket"
        ? { ...collection, ideaIds: [...collection.ideaIds, ...missing] }
        : collection,
    ),
  };
}
