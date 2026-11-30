import type { Library } from "./library.ts";
import type { Story } from "./stories.ts";
import { findStory } from "./stories.ts";
import type { DynamicCatalog } from "./dynamic-catalog.ts";
import {
  rememberPackCard,
  type PackVersionReference,
} from "./pack-references.ts";

/** Use verified live entries and the host's installed release digests. */
export function rememberStoryReferences(
  library: Library,
  story: Story,
  catalog: DynamicCatalog,
  versions: readonly PackVersionReference[],
  cardIds: readonly string[] = story.ideaIds,
): Library {
  if (JSON.stringify(catalog.findStory(story.id)) !== JSON.stringify(story))
    throw new Error(
      "This story changed. Reopen the current story before saving.",
    );
  let prepared = library;
  for (const id of cardIds) {
    if (!story.ideaIds.includes(id))
      throw new Error("That card does not belong to this story.");
    if (!id.startsWith("pack:")) continue;
    const idea = catalog.findIdea(id);
    const context = catalog.cardContext(id);
    const release = versions.find(
      (version) => version.packId === context?.packId,
    );
    if (
      !idea ||
      !context ||
      !release ||
      catalog.resolveCard(id).status !== "available"
    )
      throw new Error(
        "This story is unavailable. Your saved references were kept.",
      );
    prepared = rememberPackCard(
      prepared,
      { id, title: idea.title, packTitle: context.packTitle },
      release,
    );
  }
  return prepared;
}

/** Explicit learning and saving are separate from the reader's last place. */
export function sourceProgress(
  story: Story,
  library: Library,
  catalog?: DynamicCatalog,
) {
  const available = catalog ? catalog.findStory(story.id) : findStory(story.id);
  const savedIds = new Set(
    library.collections.flatMap((collection) => collection.ideaIds),
  );
  const position = library.discovery.storyPositions[story.id];
  return {
    total: story.ideaIds.length,
    learned: story.ideaIds.filter((id) => library.readIds.includes(id)).length,
    saved: story.ideaIds.filter((id) => savedIds.has(id)).length,
    resumeIdeaId:
      available?.ideaIds.includes(position) &&
      (!position.startsWith("pack:") ||
        catalog?.resolveCard(position).status === "available")
        ? position
        : null,
  };
}

/** Saves the deck atomically; it never toggles an already saved card off. */
export function saveStoryToPocket(
  library: Library,
  story: Story,
  catalog?: DynamicCatalog,
): Library {
  const available = catalog ? catalog.findStory(story.id) : findStory(story.id);
  if (
    !available ||
    JSON.stringify(available) !== JSON.stringify(story) ||
    story.ideaIds.some(
      (id) =>
        id.startsWith("pack:") &&
        catalog?.resolveCard(id).status !== "available",
    )
  )
    throw new Error(
      "This story changed or is unavailable. Reopen the current story before saving.",
    );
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
