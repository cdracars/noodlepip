import { ideaIds } from "./catalog.ts";

export interface Collection {
  id: string;
  name: string;
  ideaIds: string[];
}
export interface Library {
  version: 1;
  collections: Collection[];
  readIds: string[];
}
export const emptyLibrary = (): Library => ({
  version: 1,
  collections: [{ id: "pocket", name: "My pocket", ideaIds: [] }],
  readIds: [],
});

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function validIds(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= ideaIds.size &&
    value.every((id: unknown) => typeof id === "string" && ideaIds.has(id)) &&
    new Set(value).size === value.length
  );
}
export function parseLibrary(raw: string): Library {
  const value: unknown = JSON.parse(raw);
  if (
    !record(value) ||
    value.version !== 1 ||
    !validIds(value.readIds) ||
    !Array.isArray(value.collections) ||
    value.collections.length < 1 ||
    value.collections.length > 100
  )
    throw new Error(
      "This library format is not supported. Your stored data was kept.",
    );
  const collections: Collection[] = [];
  for (const item of value.collections) {
    if (
      !record(item) ||
      typeof item.id !== "string" ||
      !/^[a-zA-Z0-9-]{1,80}$/.test(item.id) ||
      typeof item.name !== "string" ||
      !item.name.trim() ||
      item.name.length > 40 ||
      !validIds(item.ideaIds)
    )
      throw new Error(
        "This library contains an invalid collection. Your stored data was kept.",
      );
    collections.push({
      id: item.id,
      name: item.name,
      ideaIds: [...item.ideaIds],
    });
  }
  if (
    new Set(collections.map((item) => item.id)).size !== collections.length ||
    !collections.some((item) => item.id === "pocket")
  )
    throw new Error(
      "This library is missing its pocket or has duplicate collections.",
    );
  return { version: 1, collections, readIds: [...value.readIds] };
}
export function toggleSaved(
  library: Library,
  ideaId: string,
  collectionId: string,
): Library {
  if (
    !ideaIds.has(ideaId) ||
    !library.collections.some((item) => item.id === collectionId)
  )
    throw new Error("That idea or collection could not be found.");
  return {
    ...library,
    collections: library.collections.map((item) =>
      item.id !== collectionId
        ? item
        : {
            ...item,
            ideaIds: item.ideaIds.includes(ideaId)
              ? item.ideaIds.filter((id) => id !== ideaId)
              : [...item.ideaIds, ideaId],
          },
    ),
  };
}
export function addCollection(
  library: Library,
  name: string,
  id: string,
): Library {
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > 40)
    throw new Error("Use a collection name between 1 and 40 characters.");
  if (library.collections.length >= 100)
    throw new Error("You have reached the limit of 100 collections.");
  if (
    library.collections.some(
      (item) =>
        item.name.toLowerCase() === trimmed.toLowerCase() || item.id === id,
    )
  )
    throw new Error("That collection already exists.");
  return {
    ...library,
    collections: [...library.collections, { id, name: trimmed, ideaIds: [] }],
  };
}
export function markRead(library: Library, id: string): Library {
  if (!ideaIds.has(id)) throw new Error("That idea could not be found.");
  return library.readIds.includes(id)
    ? library
    : { ...library, readIds: [...library.readIds, id] };
}
