import {
  parseLibrary,
  sameRevisionAssociation,
  type Library,
} from "./library.ts";
import { mergePersonalIdeas } from "./personal-ideas.ts";
import { mergeDiscovery } from "./discovery.ts";
import { mergeSearchPresets } from "./search-presets.ts";
import {
  mergeExternalCardReferences,
  mergePackVersionReferences,
  mergeRetiredCardReferences,
} from "./pack-references.ts";

export type RestoreMode = "merge" | "replace";
export interface Backup {
  library: Library;
  exportedAt: string;
}
export const maxBackupBytes = 2_000_000;
export const maxBackupCharacters = 2_000_000;
export function exportBackup(library: Library, now = new Date()): string {
  return JSON.stringify(
    {
      format: "noodlepip.backup",
      version: 1,
      exportedAt: now.toISOString(),
      library: parseLibrary(JSON.stringify(library)),
    },
    null,
    2,
  );
}
export function importBackup(raw: string): Backup {
  if (raw.length > maxBackupCharacters)
    throw new Error(
      "Backup text exceeds the 2,000,000-character limit. Choose a smaller Noodlepip backup.",
    );
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    throw new Error(
      "This file is not valid JSON. Your library has not changed.",
    );
  }
  if (
    typeof value !== "object" ||
    value === null ||
    !("format" in value) ||
    value.format !== "noodlepip.backup" ||
    !("version" in value) ||
    value.version !== 1 ||
    !("exportedAt" in value) ||
    typeof value.exportedAt !== "string" ||
    !Number.isFinite(Date.parse(value.exportedAt)) ||
    !("library" in value)
  )
    throw new Error(
      "This is not a supported Noodlepip backup. Your library has not changed.",
    );
  return {
    exportedAt: value.exportedAt,
    library: parseLibrary(JSON.stringify(value.library)),
  };
}
export function summarize(library: Library) {
  return {
    collections: library.collections.length,
    saved: new Set(library.collections.flatMap((item) => item.ideaIds)).size,
    read: library.readIds.length,
    reviews: library.reviews.length,
    personalIdeas: library.personalIdeas.length,
  };
}
function mergeReflections(first: string, second: string): string {
  if (!first.trim()) return second;
  if (!second.trim() || first.includes(second)) return first;
  if (second.includes(first)) return second;
  const combined = `${first}\n\nAdditional reflection:\n${second}`;
  if (combined.length > 4000)
    throw new Error(
      "Two reflections would exceed 4,000 characters when combined. Export both libraries and shorten those reflections before merging, or preview Replace.",
    );
  return combined;
}
export function mergeLibraries(current: Library, incoming: Library): Library {
  const personal = mergePersonalIdeas(
    current.personalIdeas,
    incoming.personalIdeas,
  );
  const mapId = (id: string) => personal.remap.get(id) ?? id;
  const remappedIncoming = {
    ...incoming,
    collections: incoming.collections.map((item) => ({
      ...item,
      ideaIds: [...new Set(item.ideaIds.map(mapId))],
    })),
    readIds: [...new Set(incoming.readIds.map(mapId))],
    reviews: incoming.reviews.map((item) => ({
      ...item,
      ideaId: mapId(item.ideaId),
    })),
  };
  const collections = current.collections.map((item) => ({
    ...item,
    ideaIds: [...item.ideaIds],
  }));
  for (const item of remappedIncoming.collections) {
    const match = collections.find((existing) =>
      item.id === "pocket"
        ? existing.id === "pocket"
        : existing.id !== "pocket" &&
          existing.name.toLowerCase() === item.name.toLowerCase(),
    );
    if (match) {
      if (
        match.description.trim() &&
        item.description.trim() &&
        match.description !== item.description
      )
        throw new Error(
          `Collection "${match.name}" has conflicting descriptions. Keep both backups and edit the descriptions before merging, or preview Replace.`,
        );
      if (!match.description.trim() && item.description.trim())
        match.description = item.description;
      match.ideaIds = [...new Set([...match.ideaIds, ...item.ideaIds])];
      continue;
    }
    let id = item.id;
    let suffix = 1;
    while (collections.some((existing) => existing.id === id))
      id = `import-${suffix++}`;
    if (collections.length >= 100)
      throw new Error(
        "Merging would exceed 100 collections. Combine collections first or preview Replace instead.",
      );
    collections.push({ ...item, id, ideaIds: [...item.ideaIds] });
  }
  const reviews = current.reviews.map((item) => ({ ...item }));
  for (const item of remappedIncoming.reviews) {
    const index = reviews.findIndex(
      (existing) => existing.ideaId === item.ideaId,
    );
    if (index === -1) reviews.push({ ...item });
    else {
      const existing = reviews[index];
      if (
        existing.reflection.trim() &&
        item.reflection.trim() &&
        !sameRevisionAssociation(
          existing.reflectionRevision,
          item.reflectionRevision,
        )
      )
        throw new Error(
          "These reflections refer to different editorial revisions. Export both libraries and review the notes before merging. Your data was kept.",
        );
      const reflection = mergeReflections(existing.reflection, item.reflection);
      const reflectionRevision = existing.reflection.trim()
        ? existing.reflectionRevision
        : item.reflection.trim()
          ? item.reflectionRevision
          : existing.reflectionRevision;
      reviews[index] = {
        ...((item.lastReviewedAt ?? -1) > (existing.lastReviewedAt ?? -1)
          ? item
          : existing),
        reflection,
        reflectionRevision,
        suspended: existing.suspended || item.suspended,
      };
    }
  }
  const learningEvents = new Map(
    current.learningEvents.map((event) => [event.ideaId, { ...event }]),
  );
  for (const event of incoming.learningEvents) {
    const ideaId = mapId(event.ideaId);
    const previous = learningEvents.get(ideaId);
    if (!previous || event.learnedAt < previous.learnedAt)
      learningEvents.set(ideaId, { ideaId, learnedAt: event.learnedAt });
  }
  return parseLibrary(
    JSON.stringify({
      version: 11,
      externalCards: mergeExternalCardReferences(
        current.externalCards,
        incoming.externalCards,
      ),
      packVersions: mergePackVersionReferences(
        current.packVersions,
        incoming.packVersions,
      ),
      retiredCards: mergeRetiredCardReferences(
        current.retiredCards,
        incoming.retiredCards,
      ),
      collections,
      readIds: [...new Set([...current.readIds, ...remappedIncoming.readIds])],
      reviews,
      personalIdeas: personal.personalIdeas,
      learningEvents: [...learningEvents.values()],
      preferences: {
        ...current.preferences,
        searchPresets: mergeSearchPresets(
          current.preferences.searchPresets,
          incoming.preferences.searchPresets,
        ),
        hiddenTopics: [
          ...new Set([
            ...current.preferences.hiddenTopics,
            ...incoming.preferences.hiddenTopics,
          ]),
        ],
      },
      discovery: mergeDiscovery(
        current.discovery,
        incoming.discovery,
        personal.remap,
      ),
    }),
  );
}
