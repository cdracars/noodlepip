/** Runtime locale detection is read-only; failures leave a readable English UI. */
export function deviceLocale(): string | undefined {
  try {
    const locale = Intl.DateTimeFormat().resolvedOptions().locale;
    return typeof locale === "string" ? locale : undefined;
  } catch {
    return undefined;
  }
}
