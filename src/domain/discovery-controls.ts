import type { Library } from "./library.ts";
import { ideas } from "./catalog.ts";
import { storyForIdea } from "./stories.ts";
import type { DynamicCatalog } from "./dynamic-catalog.ts";
import {
  decodeEditorialIdentity,
  encodeEditorialIdentity,
} from "./editorial-revisions.ts";

export type DiscoveryPreset = "focused" | "balanced" | "wide";

export interface DiscoverySource {
  key: string;
  title: string;
  cardCount: number;
  available: boolean;
}
const sources = new Map<string, DiscoverySource>();
const ideaSources = new Map<string, DiscoverySource>();
for (const idea of ideas) {
  const story = storyForIdea(idea.id);
  const key = story ? `story:${story.id}` : `idea:${idea.id}`;
  let source = sources.get(key);
  if (!source) {
    source = {
      key,
      title: story?.title ?? idea.title,
      cardCount: 0,
      available: true,
    };
    sources.set(key, source);
  }
  source.cardCount++;
  ideaSources.set(idea.id, source);
}
export const catalogSourceCount = sources.size;
export function discoverySourceForIdea(
  id: string,
  catalog?: DynamicCatalog,
): DiscoverySource | undefined {
  if (catalog) {
    const idea = catalog.findIdea(id);
    if (!idea) return undefined;
    const story = catalog.storyForIdea(id);
    return {
      key: story ? `story:${story.id}` : `idea:${id}`,
      title: story?.title ?? idea.title,
      cardCount: story?.ideaIds.length ?? 1,
      available: true,
    };
  }
  return ideaSources.get(id);
}
export function discoverySource(
  key: string,
  catalog?: DynamicCatalog,
): DiscoverySource {
  if (catalog) {
    const id = key.slice(key.indexOf(":") + 1);
    const story = key.startsWith("story:") ? catalog.findStory(id) : undefined;
    const card = story
      ? catalog.findIdea(story.ideaIds[0])
      : key.startsWith("idea:")
        ? catalog.findIdea(id)
        : undefined;
    const source = card ? discoverySourceForIdea(card.id, catalog) : undefined;
    if (source?.key === key) return source;
  }
  return (
    sources.get(key) ?? {
      key,
      title: `Unavailable source: ${key}`,
      cardCount: 0,
      available: false,
    }
  );
}
export function validDiscoverySourceKey(key: string, version = 11): boolean {
  if (/^(?:story|idea):[a-zA-Z0-9][a-zA-Z0-9-]{0,79}$/.test(key)) return true;
  if (version < 11) return false;
  const prefix = key.startsWith("story:")
    ? "story"
    : key.startsWith("idea:")
      ? "idea"
      : null;
  if (!prefix) return false;
  const id = key.slice(prefix.length + 1);
  if (!id.startsWith("pack:")) return false;
  try {
    const identity = decodeEditorialIdentity(
      id,
      prefix === "story" ? "story" : "card",
    );
    return (
      identity.kind === (prefix === "story" ? "story" : "card") &&
      encodeEditorialIdentity(identity) === id
    );
  } catch {
    return false;
  }
}
function requireSourceKey(key: string) {
  if (!validDiscoverySourceKey(key))
    throw new Error("That source identifier is invalid.");
}
export function hideDiscoverySource(
  library: Library,
  key: string,
  catalog?: DynamicCatalog,
): Library {
  requireSourceKey(key);
  if (!(catalog ? discoverySource(key, catalog).available : sources.has(key)))
    throw new Error("That source is not in the catalog.");
  if (library.discovery.hiddenSourceKeys.includes(key)) return library;
  if (library.discovery.hiddenSourceKeys.length >= catalogSourceCount + 1000)
    throw new Error(
      "The hidden source limit has been reached. Restore a source first.",
    );
  return {
    ...library,
    discovery: {
      ...library.discovery,
      hiddenSourceKeys: [...library.discovery.hiddenSourceKeys, key].sort(),
    },
  };
}
export function restoreDiscoverySource(library: Library, key: string): Library {
  requireSourceKey(key);
  if (!library.discovery.hiddenSourceKeys.includes(key)) return library;
  return {
    ...library,
    discovery: {
      ...library.discovery,
      hiddenSourceKeys: library.discovery.hiddenSourceKeys.filter(
        (value) => value !== key,
      ),
    },
  };
}

export function setDiscoveryPreset(
  library: Library,
  preset: DiscoveryPreset,
): Library {
  if (!["focused", "balanced", "wide"].includes(preset))
    throw new Error("Choose an available discovery preset.");
  if (library.discovery.explorationPreset === preset) return library;
  return {
    ...library,
    discovery: { ...library.discovery, explorationPreset: preset },
  };
}
