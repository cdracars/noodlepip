import { addCollection, type Library } from "./library.ts";
import { libraryHasIdea } from "./personal-ideas.ts";

export const collectionDescriptionLimit = 500;
export const collectionPinLimit = 3;
export function toggleCollectionPin(library: Library, id: string): Library {
  collectionIndex(library, id);
  if (id === "pocket") throw new Error("Pocket already has a permanent place.");
  const pins = library.preferences.pinnedCollectionIds;
  if (!pins.includes(id) && pins.length >= collectionPinLimit)
    throw new Error("You can pin up to 3 collections. Unpin one first.");
  return {
    ...library,
    preferences: {
      ...library.preferences,
      pinnedCollectionIds: pins.includes(id)
        ? pins.filter((pin) => pin !== id)
        : [...pins, id],
    },
  };
}
export function orderedCollections(library: Library) {
  const pins = new Set(library.preferences.pinnedCollectionIds);
  return [
    ...library.collections.filter((item) => item.id === "pocket"),
    ...library.collections.filter(
      (item) => item.id !== "pocket" && pins.has(item.id),
    ),
    ...library.collections.filter(
      (item) => item.id !== "pocket" && !pins.has(item.id),
    ),
  ];
}
export function setCollectionDescription(
  library: Library,
  id: string,
  text: string,
): Library {
  const index = collectionIndex(library, id);
  if (typeof text !== "string" || text.length > collectionDescriptionLimit)
    throw new Error("Keep the collection description within 500 characters.");
  if (library.collections[index].description === text) return library;
  return {
    ...library,
    collections: library.collections.map((item, position) =>
      position === index ? { ...item, description: text } : item,
    ),
  };
}

function collectionIndex(library: Library, id: string) {
  const index = library.collections.findIndex((item) => item.id === id);
  if (index < 0)
    throw new Error(
      "We could not find that collection. Reload your library and try again.",
    );
  return index;
}

export function renameCollection(
  library: Library,
  id: string,
  name: string,
): Library {
  const index = collectionIndex(library, id);
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > 40)
    throw new Error("Use 1 to 40 characters for the collection name.");
  if (
    library.collections.some(
      (item) =>
        item.id !== id && item.name.toLowerCase() === trimmed.toLowerCase(),
    )
  )
    throw new Error("That collection name already exists.");
  if (library.collections[index].name === trimmed) return library;
  return {
    ...library,
    collections: library.collections.map((item, position) =>
      position === index ? { ...item, name: trimmed } : item,
    ),
  };
}

export function deleteCollection(library: Library, id: string): Library {
  const index = collectionIndex(library, id);
  if (id === "pocket")
    throw new Error(
      "You cannot delete your pocket. It keeps ideas safe when other collections are removed.",
    );
  const removed = library.collections[index];
  return {
    ...library,
    preferences: {
      ...library.preferences,
      pinnedCollectionIds: library.preferences.pinnedCollectionIds.filter(
        (pin) => pin !== id,
      ),
    },
    collections: library.collections
      .filter((item) => item.id !== id)
      .map((item) =>
        item.id === "pocket"
          ? {
              ...item,
              ideaIds: [...new Set([...item.ideaIds, ...removed.ideaIds])],
            }
          : item,
      ),
  };
}

export function moveCollection(
  library: Library,
  id: string,
  direction: "up" | "down",
): Library {
  const index = collectionIndex(library, id);
  const target = index + (direction === "up" ? -1 : 1);
  if (target < 0 || target >= library.collections.length) return library;
  const collections = [...library.collections];
  [collections[index], collections[target]] = [
    collections[target],
    collections[index],
  ];
  return { ...library, collections };
}

export function moveSavedIdea(
  library: Library,
  collectionId: string,
  ideaId: string,
  direction: "up" | "down",
): Library {
  const collectionPosition = collectionIndex(library, collectionId);
  const collection = library.collections[collectionPosition];
  const index = collection.ideaIds.indexOf(ideaId);
  if (index < 0)
    throw new Error(
      "That idea is no longer saved in this collection. Reload and try again.",
    );
  const target = index + (direction === "up" ? -1 : 1);
  if (target < 0 || target >= collection.ideaIds.length) return library;
  const ideaIds = [...collection.ideaIds];
  [ideaIds[index], ideaIds[target]] = [ideaIds[target], ideaIds[index]];
  return {
    ...library,
    collections: library.collections.map((item, position) =>
      position === collectionPosition ? { ...item, ideaIds } : item,
    ),
  };
}

/** One immutable transform, so the new collection cannot be published empty. */
export function createCollectionFromSelection(
  library: Library,
  sourceCollectionId: string,
  selectedIds: readonly string[],
  name: string,
  id: string,
): Library {
  if (!/^[a-zA-Z0-9-]{1,80}$/.test(id) || id === "pocket")
    throw new Error("Use a valid new collection ID.");
  const source =
    library.collections[collectionIndex(library, sourceCollectionId)];
  const selected = new Set(selectedIds);
  if (selected.size === 0)
    throw new Error("Select at least one saved idea first.");
  for (const ideaId of selected)
    if (!source.ideaIds.includes(ideaId) || !libraryHasIdea(library, ideaId))
      throw new Error(
        "A selected idea is no longer in this collection. Review your selection and try again.",
      );
  const next = addCollection(library, name, id);
  return {
    ...next,
    collections: next.collections.map((item) =>
      item.id === id
        ? {
            ...item,
            ideaIds: source.ideaIds.filter((ideaId) => selected.has(ideaId)),
          }
        : item,
    ),
  };
}
