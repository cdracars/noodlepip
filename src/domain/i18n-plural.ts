export type PluralCategory = "zero" | "one" | "two" | "few" | "many" | "other";
export type PluralForms = Partial<Record<PluralCategory, string>> & {
  other: string;
};

/**
 * Resolves the category with Intl.PluralRules. When Intl or the locale is
 * unavailable, applies the English fallback for every requested locale: one
 * only for 1, other otherwise. This preserves English UI counts; it does not
 * guarantee grammatical output for another language's supplied phrases.
 */
function selectCategory(count: number, locale: string): PluralCategory {
  try {
    return new Intl.PluralRules(locale).select(count) as PluralCategory;
  } catch {
    return count === 1 ? "one" : "other";
  }
}

/**
 * Chooses a count phrase from supplied forms; `{count}` is replaced by the exact
 * count. Counts must be non-negative safe integers; the count is never rounded or grouped.
 */
export function formatCount(
  count: number,
  forms: PluralForms,
  locale = "en",
): string {
  if (!Number.isSafeInteger(count) || count < 0)
    throw new RangeError(`Count must be a non-negative safe integer: ${count}`);
  const template = forms[selectCategory(count, locale)] ?? forms.other;
  return template.split("{count}").join(String(count));
}
