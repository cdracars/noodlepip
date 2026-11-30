import { ideas } from "./catalog.ts";
import type { Library } from "./library.ts";
import type { DynamicCatalog } from "./dynamic-catalog.ts";

// A read-only learning report for people to keep or inspect. It is not a backup and has no import path.
export const historyExportVersion = 1;

export interface HistoryExportInput {
  start: string;
  end: string;
  timeZone: string;
}
export interface HistoryExportRow {
  ideaId: string;
  title: string;
  learnedAt: number;
}
export interface LearningHistoryReport {
  version: 1;
  range: { start: string; end: string };
  timeZone: string;
  ideas: HistoryExportRow[];
}
export interface HistoryExportDescription {
  rangeLabel: string;
  timeZone: string;
  fields: readonly string[];
  exclusions: readonly string[];
  notBackup: string;
}

const dayPattern = /^(\d{4})-(\d{2})-(\d{2})$/;

// Numeric YYYYMMDD key. Multiplying the year keeps keys unambiguous for years above 9999.
function dateKey(year: number, month: number, day: number): number {
  return year * 10_000 + month * 100 + day;
}

function parseDay(value: string): number {
  const match = typeof value === "string" ? dayPattern.exec(value) : null;
  const invalid = new Error("Choose real calendar dates as YYYY-MM-DD.");
  if (!match) throw invalid;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const probe = new Date(0);
  probe.setUTCFullYear(year, month - 1, day);
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  )
    throw invalid;
  return dateKey(year, month, day);
}

function zoneFormatter(timeZone: string): Intl.DateTimeFormat {
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "numeric",
      day: "numeric",
    });
  } catch {
    throw new Error("Choose a valid timezone identifier.");
  }
}

// The local calendar date an instant falls on in the chosen zone. Each event is bucketed by its own
// timestamp, so DST transitions and skipped midnights need no offset guessing.
function localDateKey(formatter: Intl.DateTimeFormat, instant: number): number {
  const parts = new Map(
    formatter
      .formatToParts(new Date(instant))
      .map((part) => [part.type, part.value]),
  );
  return dateKey(
    Number(parts.get("year")),
    Number(parts.get("month")),
    Number(parts.get("day")),
  );
}

function compareIds(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function buildLearningHistoryReport(
  library: Library,
  input: HistoryExportInput,
  catalog?: DynamicCatalog,
): LearningHistoryReport {
  const startKey = parseDay(input.start);
  const endKey = parseDay(input.end);
  // Both strings are validated as YYYY-MM-DD, so lexical order is calendar order.
  if (input.start > input.end)
    throw new Error("The start date must not be after the end date.");
  const formatter = zoneFormatter(input.timeZone);
  // Only verified current public cards may contribute exported labels. Portable
  // missing-pack labels and private ideas never become exportable by storage alone.
  const titles = new Map(
    (catalog?.ideas ?? ideas).map((idea) => [idea.id, idea.title]),
  );

  const rows: HistoryExportRow[] = library.learningEvents
    .filter((event) => {
      if (!titles.has(event.ideaId)) return false;
      const key = localDateKey(formatter, event.learnedAt);
      return key >= startKey && key <= endKey;
    })
    .sort((a, b) => a.learnedAt - b.learnedAt || compareIds(a.ideaId, b.ideaId))
    .map((event) => ({
      ideaId: event.ideaId,
      title: titles.get(event.ideaId)!,
      learnedAt: event.learnedAt,
    }));

  return {
    version: 1,
    range: { start: input.start, end: input.end },
    timeZone: input.timeZone,
    ideas: rows,
  };
}

export function serializeLearningHistoryReport(
  report: LearningHistoryReport,
): string {
  return `${JSON.stringify(report, null, 2)}\n`;
}

export function describeLearningHistoryReport(
  report: LearningHistoryReport,
): HistoryExportDescription {
  return {
    rangeLabel: `${report.range.start} through ${report.range.end}, inclusive`,
    timeZone: report.timeZone,
    fields: [
      "version",
      "range",
      "timeZone",
      "ideas[].ideaId",
      "ideas[].title",
      "ideas[].learnedAt",
    ],
    exclusions: [
      "Private ideas, their identifiers, titles, text and reflections are excluded.",
      "Undated legacy reads are excluded; no date is invented for them.",
      "Learning outside the selected local dates in this timezone is excluded.",
      "Anything outside the public catalog is excluded.",
    ],
    notBackup:
      "This is a read-only learning report, not an importable backup. It cannot restore your library.",
  };
}

export function learningHistoryFileName(report: LearningHistoryReport): string {
  return `noodlepip-learning-report-${report.range.start}-to-${report.range.end}.json`;
}
