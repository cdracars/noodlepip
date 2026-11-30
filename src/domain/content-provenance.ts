/** Structured evidence records do not themselves establish rights or factual truth. */
export interface ProvenanceRecord {
  readonly id: string;
  readonly kind: "card" | "check" | "story" | "asset";
  readonly author: string;
  readonly editorialAuthor: string;
  readonly sourceUrl: string;
  readonly retrievedAt: string;
  readonly license: string;
  readonly attribution: string;
  readonly changes: string;
  readonly jurisdictionNote: string;
  readonly reviewerRole?:
    "ai-reviewer" | "editor" | "source-checker" | "subject-expert";
  readonly reviewDate?: string;
  readonly reviewScope?: string;
}
export interface ProvenanceError {
  readonly field: keyof ProvenanceRecord;
  readonly message: string;
}
const required = [
  "id",
  "kind",
  "author",
  "editorialAuthor",
  "sourceUrl",
  "retrievedAt",
  "license",
  "attribution",
  "changes",
  "jurisdictionNote",
] as const;

export function validateProvenance(input: unknown): ProvenanceError[] {
  const record: Record<string, unknown> =
    typeof input === "object" && input !== null && !Array.isArray(input)
      ? Object.fromEntries(Object.entries(input))
      : {};
  const errors: ProvenanceError[] = required.flatMap((field) =>
    typeof record[field] !== "string" || !record[field].trim()
      ? [{ field, message: `${field} is required.` }]
      : [],
  );
  if (
    typeof record.kind === "string" &&
    !["card", "check", "story", "asset"].includes(record.kind)
  ) {
    errors.push({
      field: "kind",
      message: "Choose card, check, story or asset.",
    });
  }
  if (typeof record.sourceUrl === "string" && record.sourceUrl.trim()) {
    try {
      const url = new URL(record.sourceUrl);
      if (url.protocol !== "https:" || url.username || url.password)
        throw new Error();
    } catch {
      errors.push({
        field: "sourceUrl",
        message: "A credential-free HTTPS source URL is required.",
      });
    }
  }
  if (typeof record.retrievedAt === "string" && record.retrievedAt.trim()) {
    const date = record.retrievedAt;
    const parsed = new Date(`${date}T00:00:00.000Z`);
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(parsed.getTime()) ||
      parsed.toISOString().slice(0, 10) !== date
    ) {
      errors.push({
        field: "retrievedAt",
        message: "Use a real calendar date (YYYY-MM-DD).",
      });
    }
  }
  if (
    Object.hasOwn(record, "reviewerRole") &&
    (typeof record.reviewerRole !== "string" ||
      !["ai-reviewer", "editor", "source-checker", "subject-expert"].includes(
        record.reviewerRole,
      ))
  ) {
    errors.push({
      field: "reviewerRole",
      message: "Choose an explicit review role.",
    });
  }
  if (
    Object.hasOwn(record, "reviewScope") &&
    (typeof record.reviewScope !== "string" || !record.reviewScope.trim())
  ) {
    errors.push({
      field: "reviewScope",
      message: "Describe the exact reviewed content and claims.",
    });
  }
  if (Object.hasOwn(record, "reviewDate")) {
    const date = record.reviewDate;
    const parsed =
      typeof date === "string"
        ? new Date(`${date}T00:00:00.000Z`)
        : new Date(NaN);
    if (
      typeof date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(parsed.getTime()) ||
      parsed.toISOString().slice(0, 10) !== date
    ) {
      errors.push({
        field: "reviewDate",
        message: "Use a real calendar date (YYYY-MM-DD).",
      });
    }
  }
  return errors;
}

/** Report migration gaps without manufacturing evidence from a content object's shape. */
export function provenanceGaps(
  items: readonly { readonly id: string; readonly evidence: unknown }[],
): { readonly id: string; readonly errors: readonly ProvenanceError[] }[] {
  return items.flatMap(({ id, evidence }) => {
    const errors = validateProvenance(evidence);
    return errors.length ? [{ id, errors }] : [];
  });
}
