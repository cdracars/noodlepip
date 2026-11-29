import type { Library } from "./library.ts";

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
