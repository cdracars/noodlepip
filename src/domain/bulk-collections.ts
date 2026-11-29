import { addCollection, type Collection, type Library } from "./library.ts";
import { libraryHasIdea } from "./personal-ideas.ts";

export interface SelectionSummary {
  selectedIds: string[];
  totalSelected: number;
  visibleSelected: number;
  outsideFilterCount: number;
  allVisibleSelected: boolean;
}

const collectionIdPattern = /^[a-zA-Z0-9-]{1,80}$/;

function findCollection(library: Library, id: string): Collection {
  const found = library.collections.find((item) => item.id === id);
  if (!found)
    throw new Error(
      "We could not find that collection. Reload your library and try again.",
    );
  return found;
}

function resolveOrderedSelection(
  library: Library,
  collection: Collection,
  selectedIds: readonly string[],
): string[] {
  const unique = [...new Set(selectedIds)];
  if (unique.length === 0)
    throw new Error("Select at least one saved idea first.");
  const present = new Set(collection.ideaIds);
  for (const id of unique) {
    if (!present.has(id) || !libraryHasIdea(library, id))
      throw new Error(
        "One or more selected ideas are no longer saved in this collection. Review your selection and try again.",
      );
  }
  const chosen = new Set(unique);
  return collection.ideaIds.filter((id) => chosen.has(id));
}

export function reconcileSelection(
  selectedIds: readonly string[],
  validIdeaIds: readonly string[],
): string[] {
  if (selectedIds.length === 0 || validIdeaIds.length === 0) return [];
  const chosen = new Set(selectedIds);
  return validIdeaIds.filter((id) => chosen.has(id));
}

export function toggleIdeaSelection(
  selectedIds: readonly string[],
  ideaId: string,
  validIdeaIds: readonly string[],
): string[] {
  const current = reconcileSelection(selectedIds, validIdeaIds);
  if (!validIdeaIds.includes(ideaId)) return current;
  const next = new Set(current);
  if (next.has(ideaId)) next.delete(ideaId);
  else next.add(ideaId);
  return validIdeaIds.filter((id) => next.has(id));
}

export function selectFilteredIdeas(
  selectedIds: readonly string[],
  filteredIdeaIds: readonly string[],
  validIdeaIds: readonly string[],
): string[] {
  const next = new Set(reconcileSelection(selectedIds, validIdeaIds));
  for (const id of filteredIdeaIds) next.add(id);
  return validIdeaIds.filter((id) => next.has(id));
}

export function selectionSummary(
  selectedIds: readonly string[],
  visibleIdeaIds: readonly string[],
  validIdeaIds: readonly string[],
): SelectionSummary {
  const reconciled = reconcileSelection(selectedIds, validIdeaIds);
  const selectedSet = new Set(reconciled);
  const uniqueVisible = [...new Set(visibleIdeaIds)].filter((id) =>
    validIdeaIds.includes(id),
  );
  const visibleSelected = uniqueVisible.filter((id) =>
    selectedSet.has(id),
  ).length;
  return {
    selectedIds: reconciled,
    totalSelected: reconciled.length,
    visibleSelected,
    outsideFilterCount: reconciled.length - visibleSelected,
    allVisibleSelected:
      uniqueVisible.length > 0 && visibleSelected === uniqueVisible.length,
  };
}

export function addIdeasToCollection(
  library: Library,
  sourceCollectionId: string,
  targetCollectionId: string,
  selectedIds: readonly string[],
): Library {
  const source = findCollection(library, sourceCollectionId);
  const target = findCollection(library, targetCollectionId);
  const ordered = resolveOrderedSelection(library, source, selectedIds);
  const existingTarget = new Set(target.ideaIds);
  const additions = ordered.filter((id) => !existingTarget.has(id));
  if (additions.length === 0) return library;
  return {
    ...library,
    collections: library.collections.map((item) =>
      item.id === targetCollectionId
        ? { ...item, ideaIds: [...item.ideaIds, ...additions] }
        : item,
    ),
  };
}

export function removeIdeasFromCollection(
  library: Library,
  collectionId: string,
  selectedIds: readonly string[],
): Library {
  const collection = findCollection(library, collectionId);
  const ordered = resolveOrderedSelection(library, collection, selectedIds);
  const removing = new Set(ordered);
  return {
    ...library,
    collections: library.collections.map((item) =>
      item.id === collectionId
        ? { ...item, ideaIds: item.ideaIds.filter((id) => !removing.has(id)) }
        : item,
    ),
  };
}

export function moveIdeasBetweenCollections(
  library: Library,
  sourceCollectionId: string,
  targetCollectionId: string,
  selectedIds: readonly string[],
): Library {
  const source = findCollection(library, sourceCollectionId);
  const target = findCollection(library, targetCollectionId);
  const ordered = resolveOrderedSelection(library, source, selectedIds);
  if (sourceCollectionId === targetCollectionId)
    throw new Error("Choose a different collection to move these ideas into.");
  const moving = new Set(ordered);
  const existingTarget = new Set(target.ideaIds);
  const additions = ordered.filter((id) => !existingTarget.has(id));
  return {
    ...library,
    collections: library.collections.map((item) => {
      if (item.id === sourceCollectionId)
        return {
          ...item,
          ideaIds: item.ideaIds.filter((id) => !moving.has(id)),
        };
      if (item.id === targetCollectionId)
        return {
          ...item,
          ideaIds: [...item.ideaIds, ...additions],
        };
      return item;
    }),
  };
}

export function makeCollectionId(existingIds: readonly string[] = []): string {
  const taken = new Set(existingIds);
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const suffix = Math.random().toString(36).slice(2, 8) || "0";
    const id = `collection-${Date.now()}-${suffix}`;
    if (!taken.has(id) && collectionIdPattern.test(id)) return id;
  }
  let counter = 1;
  while (taken.has(`collection-${Date.now()}-${counter}`)) counter += 1;
  return `collection-${Date.now()}-${counter}`;
}

export function suggestDuplicateName(
  library: Library,
  sourceName: string,
): string {
  const existing = new Set(
    library.collections.map((item) => item.name.trim().toLowerCase()),
  );
  const base = sourceName.trim() || "Collection";
  const format = (suffix: string) => {
    const allowed = Math.max(1, 40 - suffix.length);
    return `${base.slice(0, allowed).trimEnd()}${suffix}`;
  };
  const first = format(" copy");
  if (!existing.has(first.toLowerCase())) return first;
  for (let count = 2; count <= 200; count += 1) {
    const candidate = format(` copy ${count}`);
    if (!existing.has(candidate.toLowerCase())) return candidate;
  }
  return format(` ${Date.now().toString(36).slice(-4)}`);
}

export function duplicateCollection(
  library: Library,
  sourceCollectionId: string,
  name: string,
  newId: string,
): Library {
  const source = findCollection(library, sourceCollectionId);
  if (newId === "pocket" || !collectionIdPattern.test(newId))
    throw new Error(
      "Could not create a valid collection identity. Please try again.",
    );
  const withNew = addCollection(library, name, newId);
  return {
    ...withNew,
    collections: withNew.collections.map((item) =>
      item.id === newId ? { ...item, ideaIds: [...source.ideaIds] } : item,
    ),
  };
}
