import type { Library } from "./library.ts";
import { ideas } from "./catalog.ts";
import { storyForIdea } from "./stories.ts";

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
): DiscoverySource | undefined {
  return ideaSources.get(id);
}
export function discoverySource(key: string): DiscoverySource {
  return (
    sources.get(key) ?? {
      key,
      title: `Unavailable source: ${key}`,
      cardCount: 0,
      available: false,
    }
  );
}
function requireSourceKey(key: string) {
  if (!/^(?:story|idea):[a-zA-Z0-9][a-zA-Z0-9-]{0,79}$/.test(key))
    throw new Error("That source identifier is invalid.");
}
export function hideDiscoverySource(library: Library, key: string): Library {
  requireSourceKey(key);
  if (!sources.has(key)) throw new Error("That source is not in the catalog.");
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
