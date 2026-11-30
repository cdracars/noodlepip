import { ideaTopics } from "./catalog.ts";
import {
  normalizeSearch,
  parseSearchQuery,
  type CatalogSearchOptions,
} from "./catalog-search.ts";

export interface SearchPreset extends Required<CatalogSearchOptions> {
  id: string;
  name: string;
}
export const searchPresetLimit = 10;
const invalidMessage = "Invalid search presets.";
const fields = [
  "id",
  "name",
  "query",
  "topic",
  "kind",
  "savedOnly",
  "learning",
  "availability",
  "length",
  "sort",
  "includeHidden",
];
function invalid(): never {
  throw new Error(invalidMessage);
}
function dataRecord(
  value: unknown,
  allowed: readonly string[],
): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value))
    invalid();
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== null && prototype !== Object.prototype) invalid();
  const descriptors = Object.getOwnPropertyDescriptors(value);
  const result: Record<string, unknown> = Object.create(null);
  for (const key of Reflect.ownKeys(descriptors)) {
    if (typeof key !== "string" || !allowed.includes(key)) invalid();
    const descriptor = descriptors[key];
    if (!("value" in descriptor)) invalid();
    result[key] = descriptor.value;
  }
  return result;
}
function text(value: unknown, max: number): value is string {
  return (
    typeof value === "string" &&
    value.length <= max &&
    !/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(
      value,
    )
  );
}
function parsePreset(value: unknown): SearchPreset {
  const item = dataRecord(value, fields);
  if (
    !text(item.id, 80) ||
    !/^[a-zA-Z0-9-]{1,80}$/.test(item.id) ||
    !text(item.name, Number.MAX_SAFE_INTEGER) ||
    !item.name.trim() ||
    item.name.trim().length > 40 ||
    !text(item.query, 500) ||
    parseSearchQuery(normalizeSearch(item.query)).error ||
    !["All ideas", ...ideaTopics].includes(item.topic as "All ideas") ||
    !["all", "book", "article", "original", "personal"].includes(
      item.kind as string,
    ) ||
    typeof item.savedOnly !== "boolean" ||
    !["all", "learned", "unlearned"].includes(item.learning as string) ||
    !["all", "watch", "try"].includes(item.availability as string) ||
    !["all", "short", "medium", "long"].includes(item.length as string) ||
    !["relevance", "title", "shortest", "oldest", "newest"].includes(
      item.sort as string,
    ) ||
    typeof item.includeHidden !== "boolean"
  )
    invalid();
  return { ...item, name: item.name.trim() } as SearchPreset;
}
export function parseSearchPresets(value: unknown): SearchPreset[] {
  try {
    if (!Array.isArray(value)) invalid();
    const descriptors = Object.getOwnPropertyDescriptors(value as object);
    const length: unknown = descriptors.length.value;
    if (typeof length !== "number" || length > searchPresetLimit) invalid();
    if (Reflect.ownKeys(descriptors).length !== length + 1) invalid();
    const parsed: SearchPreset[] = [];
    for (let index = 0; index < length; index += 1) {
      const descriptor = descriptors[String(index)];
      if (!descriptor || !("value" in descriptor)) invalid();
      const item = parsePreset(descriptor.value);
      if (
        parsed.some(
          (existing) =>
            existing.id === item.id ||
            existing.name.toLowerCase() === item.name.toLowerCase(),
        )
      )
        invalid();
      parsed.push(item);
    }
    return parsed;
  } catch {
    return invalid();
  }
}

export interface SearchPresetInput {
  id: string;
  name: string;
  options: CatalogSearchOptions;
}
function samePayload(first: SearchPreset, second: SearchPreset): boolean {
  return fields
    .filter((key) => key !== "id" && key !== "name")
    .every(
      (key) =>
        first[key as keyof SearchPreset] === second[key as keyof SearchPreset],
    );
}
/** Snapshot search settings only; callers publish after persistence succeeds. */
export function saveSearchPreset(
  current: SearchPreset[],
  input: SearchPresetInput,
): SearchPreset[] {
  parseSearchPresets(current);
  const draft = dataRecord(input, ["id", "name", "options"]);
  const options = dataRecord(
    draft.options,
    fields.filter((key) => key !== "id" && key !== "name"),
  );
  const saved = parsePreset({
    query: "",
    topic: "All ideas",
    kind: "all",
    savedOnly: false,
    learning: "all",
    availability: "all",
    length: "all",
    sort: "relevance",
    includeHidden: false,
    ...options,
    id: draft.id,
    name: draft.name,
  });
  const index = current.findIndex((item) => item.id === saved.id);
  if (
    index >= 0 &&
    current[index].name === saved.name &&
    samePayload(current[index], saved)
  )
    return current;
  const next =
    index < 0
      ? [...current, saved]
      : current.map((item, position) => (position === index ? saved : item));
  return parseSearchPresets(next);
}

export function removeSearchPreset(
  current: SearchPreset[],
  id: string,
): SearchPreset[] {
  parseSearchPresets(current);
  return current.some((item) => item.id === id)
    ? current.filter((item) => item.id !== id)
    : current;
}

export function mergeSearchPresets(
  current: SearchPreset[],
  incoming: SearchPreset[],
): SearchPreset[] {
  const merged = parseSearchPresets(current);
  const additions = parseSearchPresets(incoming);
  for (const item of additions) {
    const match = merged.find(
      (existing) => existing.name.toLowerCase() === item.name.toLowerCase(),
    );
    if (match) {
      if (!samePayload(match, item))
        throw new Error(
          "Search presets have conflicting settings. Keep both backups and resolve the conflict before merging.",
        );
      continue;
    }
    if (merged.length >= searchPresetLimit)
      throw new Error("Merging would exceed 10 search presets.");
    let id = item.id;
    let suffix = 1;
    while (merged.some((existing) => existing.id === id))
      id = `import-${suffix++}`;
    merged.push({ ...item, id });
  }
  return merged.length === current.length ? current : merged;
}
