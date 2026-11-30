import { releaseCCorrections } from "./release-c-corrections.ts";

// Public correction register rules. Pure and read-only: nothing here mutates
// reflections, grades, learned state or schedules. Editorial record: docs/corrections.md.

export const correctionChangeTypes = [
  "wording",
  "factual",
  "source",
  "retirement",
] as const;
export type CorrectionChangeType = (typeof correctionChangeTypes)[number];

/** Roles name who reviewed a change. No role here asserts that a human reviewed it. */
export const correctionReviewerRoles = [
  "author",
  "editor",
  "subject-expert",
  "source-checker",
] as const;
export type CorrectionReviewerRole = (typeof correctionReviewerRoles)[number];

export const correctionErrorCodes = [
  "malformed-entry",
  "unexpected-field",
  "invalid-id",
  "duplicate-entry-id",
  "invalid-date",
  "unknown-change-type",
  "unknown-reviewer-role",
  "empty-card-list",
  "duplicate-reference",
  "unknown-card",
  "unknown-check",
  "check-card-mismatch",
  "check-not-listed",
  "invalidation-mismatch",
  "invalid-query",
] as const;
export type CorrectionErrorCode = (typeof correctionErrorCodes)[number];

/** A named, code-bearing rejection. Callers branch on `code`, never on the message. */
export class CorrectionError extends Error {
  readonly code: CorrectionErrorCode;
  readonly entryId: string | undefined;

  constructor(code: CorrectionErrorCode, message: string, entryId?: string) {
    super(message);
    this.name = "CorrectionError";
    this.code = code;
    this.entryId = entryId;
  }
}

export interface CorrectionEntry {
  readonly id: string;
  readonly date: string;
  readonly cardIds: readonly string[];
  readonly checkIds: readonly string[];
  readonly changeType: CorrectionChangeType;
  readonly reviewerRole: CorrectionReviewerRole;
  /** Derived from changeType and checked on parse; factual and source changes invalidate review. */
  readonly invalidatesReview: boolean;
}

/** Catalog snapshot the rules validate against. Real `ideas` and `checks` arrays fit directly. */
export interface CorrectionCatalog {
  readonly cards: readonly { readonly id: string }[];
  readonly checks: readonly { readonly id: string; readonly ideaId: string }[];
}

/** Verified editorial records for catalog content; not a claim of human review. */
export const seedCorrections: readonly unknown[] = [
  ...releaseCCorrections,
  {
    id: "corr-release-d-bush-link-locator",
    date: "2026-11-30",
    cardIds: ["discovery-d-bush-connect-notes"],
    checkIds: ["check-d-bush-connect-notes"],
    changeType: "wording",
    reviewerRole: "source-checker",
    invalidatesReview: false,
  },
];

export type ReviewFlag = {
  readonly kind: "check" | "reflection";
  /** A check ID for kind "check"; a card ID for kind "reflection", since reflections are keyed by card. */
  readonly id: string;
  readonly correctionId: string;
  readonly changeType: "factual" | "source";
};

/** Structural match for a library review row. Only these two fields are read. */
export interface ReflectionRow {
  readonly ideaId: string;
  readonly reflection: string;
}

/** Query fields are untrusted UI input, so they are typed as strings and validated on read. */
export interface CorrectionQuery {
  readonly cardId?: string;
  readonly changeType?: string;
  readonly from?: string;
  readonly to?: string;
}

export interface CorrectionReportRow {
  readonly id: string;
  readonly date: string;
  readonly changeType: CorrectionChangeType;
  readonly reviewerRole: CorrectionReviewerRole;
  readonly cardIds: readonly string[];
  readonly checkIds: readonly string[];
  readonly invalidatesReview: boolean;
}

export interface CorrectionReport {
  /** "unpopulated" means no correction has been recorded, so the UI must not show history. */
  readonly status: "unpopulated" | "recorded";
  readonly entries: readonly CorrectionReportRow[];
}

const allowedFields: ReadonlySet<string> = new Set([
  "id",
  "date",
  "cardIds",
  "checkIds",
  "changeType",
  "reviewerRole",
  "invalidatesReview",
]);
const correctionIdPattern = /^corr-[a-z0-9]+(?:-[a-z0-9]+)*$/;
const referenceIdPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCalendarDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return (
    Number.isFinite(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

function isChangeType(value: unknown): value is CorrectionChangeType {
  return (correctionChangeTypes as readonly unknown[]).includes(value);
}

function isReviewerRole(value: unknown): value is CorrectionReviewerRole {
  return (correctionReviewerRoles as readonly unknown[]).includes(value);
}

function invalidatesFor(changeType: CorrectionChangeType): boolean {
  return changeType === "factual" || changeType === "source";
}

function isReviewInvalidating(
  changeType: CorrectionChangeType,
): changeType is "factual" | "source" {
  return invalidatesFor(changeType);
}

function referenceList(
  value: unknown,
  field: "cardIds" | "checkIds",
  entryId: string,
): readonly string[] {
  if (!Array.isArray(value)) {
    throw new CorrectionError(
      "malformed-entry",
      `${field} must be a list of IDs.`,
      entryId,
    );
  }
  const list: readonly unknown[] = value;
  const ids: string[] = [];
  for (const item of list) {
    if (typeof item !== "string" || !referenceIdPattern.test(item)) {
      throw new CorrectionError(
        "invalid-id",
        `${field} contains an ID that is not a lowercase slug.`,
        entryId,
      );
    }
    if (ids.includes(item)) {
      throw new CorrectionError(
        "duplicate-reference",
        `${field} lists ${item} more than once.`,
        entryId,
      );
    }
    ids.push(item);
  }
  return ids;
}

export function parseCorrectionEntry(
  input: unknown,
  catalog: CorrectionCatalog,
): CorrectionEntry {
  if (!isRecord(input)) {
    throw new CorrectionError(
      "malformed-entry",
      "A correction must be an object.",
    );
  }
  const entryId = typeof input.id === "string" ? input.id : undefined;
  for (const key of Object.keys(input)) {
    if (!allowedFields.has(key)) {
      throw new CorrectionError(
        "unexpected-field",
        `Unexpected correction field ${key}.`,
        entryId,
      );
    }
  }
  if (typeof input.id !== "string" || !correctionIdPattern.test(input.id)) {
    throw new CorrectionError(
      "invalid-id",
      "A correction ID must start with corr- and use lowercase words.",
    );
  }
  const id = input.id;
  if (!isCalendarDate(input.date)) {
    throw new CorrectionError(
      "invalid-date",
      "Use a real calendar date (YYYY-MM-DD).",
      id,
    );
  }
  if (!isChangeType(input.changeType)) {
    throw new CorrectionError(
      "unknown-change-type",
      "Choose wording, factual, source or retirement.",
      id,
    );
  }
  if (!isReviewerRole(input.reviewerRole)) {
    throw new CorrectionError(
      "unknown-reviewer-role",
      "Choose a listed reviewer role.",
      id,
    );
  }
  const changeType = input.changeType;
  const cardIds = referenceList(input.cardIds, "cardIds", id);
  if (cardIds.length === 0) {
    throw new CorrectionError(
      "empty-card-list",
      "A correction must name at least one card.",
      id,
    );
  }
  for (const cardId of cardIds) {
    if (!catalog.cards.some((card) => card.id === cardId)) {
      throw new CorrectionError(
        "unknown-card",
        `Card ${cardId} is not in the catalog.`,
        id,
      );
    }
  }
  const checkIds = referenceList(input.checkIds, "checkIds", id);
  for (const checkId of checkIds) {
    const check = catalog.checks.find((candidate) => candidate.id === checkId);
    if (!check) {
      throw new CorrectionError(
        "unknown-check",
        `Check ${checkId} is not in the catalog.`,
        id,
      );
    }
    if (!cardIds.includes(check.ideaId)) {
      throw new CorrectionError(
        "check-card-mismatch",
        `Check ${checkId} belongs to ${check.ideaId}, not the listed cards.`,
        id,
      );
    }
  }
  if (invalidatesFor(changeType)) {
    // A factual or source change must flag every check on its cards, so none can be missed silently.
    for (const check of catalog.checks) {
      if (cardIds.includes(check.ideaId) && !checkIds.includes(check.id)) {
        throw new CorrectionError(
          "check-not-listed",
          `Check ${check.id} is on an affected card and must be listed.`,
          id,
        );
      }
    }
  }
  if (typeof input.invalidatesReview !== "boolean") {
    throw new CorrectionError(
      "malformed-entry",
      "invalidatesReview must be true or false.",
      id,
    );
  }
  if (input.invalidatesReview !== invalidatesFor(changeType)) {
    throw new CorrectionError(
      "invalidation-mismatch",
      `A ${changeType} change must set invalidatesReview to ${invalidatesFor(changeType)}.`,
      id,
    );
  }
  return {
    id,
    date: input.date,
    cardIds,
    checkIds,
    changeType,
    reviewerRole: input.reviewerRole,
    invalidatesReview: input.invalidatesReview,
  };
}

/** Parse every entry and reject duplicate IDs. An empty input is a valid, empty register. */
export function buildCorrectionRegister(
  inputs: readonly unknown[],
  catalog: CorrectionCatalog,
): readonly CorrectionEntry[] {
  const seen = new Set<string>();
  return inputs.map((input) => {
    const entry = parseCorrectionEntry(input, catalog);
    if (seen.has(entry.id)) {
      throw new CorrectionError(
        "duplicate-entry-id",
        `Correction ${entry.id} occurs more than once.`,
        entry.id,
      );
    }
    seen.add(entry.id);
    return entry;
  });
}

/**
 * Review flags for factual and source changes only. Wording and retirement entries
 * never flag anything. Flags are derived, so no stored review or reflection is changed.
 */
export function reviewFlagsFor(
  register: readonly CorrectionEntry[],
  reflections: readonly ReflectionRow[],
): ReviewFlag[] {
  return register.flatMap((entry) => {
    if (!isReviewInvalidating(entry.changeType)) return [];
    const changeType = entry.changeType;
    const checkFlags: ReviewFlag[] = entry.checkIds.map((checkId) => ({
      kind: "check",
      id: checkId,
      correctionId: entry.id,
      changeType,
    }));
    const reflectionFlags: ReviewFlag[] = reflections
      .filter(
        (row) =>
          entry.cardIds.includes(row.ideaId) && row.reflection.trim() !== "",
      )
      .map((row) => ({
        kind: "reflection",
        id: row.ideaId,
        correctionId: entry.id,
        changeType,
      }));
    return [...checkFlags, ...reflectionFlags];
  });
}

/** Public history query for the correction-history UI. Newest first; ties sort by ID. */
export function correctionReport(
  register: readonly CorrectionEntry[],
  catalog: CorrectionCatalog,
  query: CorrectionQuery = {},
): CorrectionReport {
  if (
    query.cardId !== undefined &&
    !catalog.cards.some((card) => card.id === query.cardId)
  ) {
    throw new CorrectionError(
      "unknown-card",
      `Card ${query.cardId} is not in the catalog.`,
    );
  }
  if (query.changeType !== undefined && !isChangeType(query.changeType)) {
    throw new CorrectionError(
      "unknown-change-type",
      "Choose wording, factual, source or retirement.",
    );
  }
  if (query.from !== undefined && !isCalendarDate(query.from)) {
    throw new CorrectionError(
      "invalid-date",
      "Use a real calendar date (YYYY-MM-DD).",
    );
  }
  if (query.to !== undefined && !isCalendarDate(query.to)) {
    throw new CorrectionError(
      "invalid-date",
      "Use a real calendar date (YYYY-MM-DD).",
    );
  }
  if (
    query.from !== undefined &&
    query.to !== undefined &&
    query.from > query.to
  ) {
    throw new CorrectionError(
      "invalid-query",
      "The from date must not be after the to date.",
    );
  }
  const entries = register
    .filter(
      (entry) =>
        query.cardId === undefined || entry.cardIds.includes(query.cardId),
    )
    .filter(
      (entry) =>
        query.changeType === undefined || entry.changeType === query.changeType,
    )
    .filter((entry) => query.from === undefined || entry.date >= query.from)
    .filter((entry) => query.to === undefined || entry.date <= query.to)
    .sort((a, b) =>
      a.date === b.date
        ? a.id < b.id
          ? -1
          : a.id > b.id
            ? 1
            : 0
        : a.date < b.date
          ? 1
          : -1,
    )
    .map((entry) => ({
      id: entry.id,
      date: entry.date,
      changeType: entry.changeType,
      reviewerRole: entry.reviewerRole,
      cardIds: entry.cardIds,
      checkIds: entry.checkIds,
      invalidatesReview: entry.invalidatesReview,
    }));
  return {
    status: register.length === 0 ? "unpopulated" : "recorded",
    entries,
  };
}
