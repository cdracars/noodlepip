export type LanguagePreference = "system" | "en" | "es";
export type NavigationLocale = "en" | "es";

/** Resolves a navigation catalog without changing device timezone or user data. */
export function resolveLocale(
  preference: LanguagePreference,
  systemLocale: unknown,
): NavigationLocale {
  if (preference !== "system") return preference;
  if (typeof systemLocale !== "string" || !systemLocale.trim()) return "en";
  try {
    const canonical = Intl.getCanonicalLocales(systemLocale)[0];
    return canonical?.split("-")[0] === "es" ? "es" : "en";
  } catch {
    return "en";
  }
}

/** Formatting can retain system regions beyond the two navigation catalogs. */
export function resolveFormattingLocale(
  preference: LanguagePreference,
  systemLocale: unknown,
): string {
  if (preference !== "system") return preference;
  if (typeof systemLocale !== "string" || !systemLocale.trim()) return "en";
  try {
    const canonical = Intl.getCanonicalLocales(systemLocale)[0];
    return canonical && Intl.DateTimeFormat.supportedLocalesOf(canonical).length
      ? canonical
      : "en";
  } catch {
    return "en";
  }
}
