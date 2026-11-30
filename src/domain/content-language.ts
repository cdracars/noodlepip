import type { DynamicCatalog } from "./dynamic-catalog.ts";

/** Bounded BCP 47 metadata, not evidence of translation quality. */
export function canonicalContentLanguage(value: unknown): string | null {
  if (
    typeof value !== "string" ||
    value.length > 63 ||
    !/^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/.test(value)
  )
    return null;
  if (
    typeof Intl !== "undefined" &&
    typeof Intl.getCanonicalLocales === "function"
  ) {
    try {
      return Intl.getCanonicalLocales(value)[0] ?? null;
    } catch {
      return null;
    }
  }
  return value
    .split("-")
    .map((part, index) =>
      index === 0
        ? part.toLowerCase()
        : /^[A-Za-z]{2}$/.test(part)
          ? part.toUpperCase()
          : /^[A-Za-z]{4}$/.test(part)
            ? part[0].toUpperCase() + part.slice(1).toLowerCase()
            : part.toLowerCase(),
    )
    .join("-");
}
export function languageBase(value: string | undefined): string {
  return canonicalContentLanguage(value)?.split("-")[0] ?? "en";
}
type LanguageCatalog = { cardContext?: DynamicCatalog["cardContext"] };
export function contentLanguageForIdea(
  id: string,
  catalog?: LanguageCatalog,
): string {
  return catalog?.cardContext?.(id)?.language ?? "en";
}
/** Match by base language. English is the bundled fallback when no device-language card exists. */
export function discoveryLanguage(
  ids: readonly string[],
  deviceLanguage: string | undefined,
  catalog?: LanguageCatalog,
): string {
  const wanted = languageBase(deviceLanguage);
  return ids.some(
    (id) => languageBase(contentLanguageForIdea(id, catalog)) === wanted,
  )
    ? wanted
    : "en";
}
