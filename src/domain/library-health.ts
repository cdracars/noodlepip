import { activities } from "./activities.ts";
import { summarize } from "./backup.ts";
import { ideas } from "./catalog.ts";
import { checks } from "./checks.ts";
import type { Library } from "./library.ts";
import type { Snapshot } from "./storage.ts";
import { stories } from "./stories.ts";
import { videos } from "./videos.ts";

/** Files to look for in an offline copy, grouped under one reader-facing name. */
export interface CheckedFiles {
  label: string;
  urls: readonly string[];
}
export interface OfflineCopy {
  entries: number;
  items: { label: string; found: number; total: number }[];
}
export type OfflineReport =
  /** Content is inside the installed app; there is no web cache to inspect. */
  | { kind: "native" }
  /** The browser cannot offer offline copies here. */
  | { kind: "unsupported" }
  /** Inspection itself failed, so nothing is known. */
  | { kind: "unreadable" }
  | {
      kind: "web";
      /** Whether this page is being served through any service worker. */
      controlled: boolean;
      /** Who holds the app's scope: Noodlepip's worker, another worker, or none. */
      owner: "own" | "foreign" | "none";
      workers: {
        active: string | null;
        waiting: string | null;
        installing: string | null;
      };
      /** One per Noodlepip cache. The browser does not say which one a worker reads. */
      copies: OfflineCopy[];
    };
export interface OfflineActionResult {
  outcome:
    | "cleared"
    | "active"
    | "current"
    | "waiting"
    | "incomplete"
    | "pending"
    | "failed"
    | "unsupported";
  message: string;
}

/** Counted from the bundled arrays, so this cannot drift from what ships. */
export function contentInventory() {
  return {
    cards: ideas.length,
    stories: stories.length,
    checks: checks.length,
    originalClips: videos.filter((item) => item.kind === "original").length,
    sourceVideos: videos.filter((item) => item.kind === "source").length,
    labs: activities.length,
  };
}

/** Size of the library exactly as the app would serialize it on its next save. */
export function librarySize(library: Library) {
  const raw = JSON.stringify(library);
  let bytes = 0;
  for (const character of raw) {
    const code = character.codePointAt(0)!;
    bytes += code <= 0x7f ? 1 : code <= 0x7ff ? 2 : code <= 0xffff ? 3 : 4;
  }
  return { characters: raw.length, bytes };
}

const platforms = ["web", "ios", "android"];
const workerStates = [
  "parsed",
  "installing",
  "installed",
  "activating",
  "activated",
  "redundant",
];
const oneOf = (allowed: readonly string[], value: string) =>
  allowed.includes(value) ? value : "unknown";
const workerState = (value: string | null) =>
  value === null ? null : oneOf(workerStates, value);

function offlineSummary(offline: OfflineReport) {
  if (offline.kind !== "web") return { kind: offline.kind };
  const sum = (copy: OfflineCopy, key: "found" | "total") =>
    copy.items.reduce((total, item) => total + item[key], 0);
  return {
    kind: offline.kind,
    controlled: offline.controlled,
    owner: offline.owner,
    active: workerState(offline.workers.active),
    waiting: workerState(offline.workers.waiting),
    installing: workerState(offline.workers.installing),
    copies: offline.copies.map((copy) => ({
      entries: copy.entries,
      checkedFilesFound: sum(copy, "found"),
      checkedFilesTotal: sum(copy, "total"),
    })),
  };
}

/**
 * Builds a report from an explicit allowlist: every field is named here and holds
 * a number, a boolean or a known state. Never spread a library or snapshot in.
 */
export function diagnosticReport(input: {
  appVersion: string;
  platform: string;
  phase: Snapshot["phase"];
  library: Library;
  offline: OfflineReport;
}): string {
  // Until a library is open, the snapshot holds a placeholder, not facts.
  let library: Record<string, number> | null = null;
  if (input.phase === "ready") {
    const totals = summarize(input.library);
    const size = librarySize(input.library);
    library = {
      collections: totals.collections,
      savedIdeas: totals.saved,
      readIdeas: totals.read,
      reviews: totals.reviews,
      personalIdeas: totals.personalIdeas,
      characters: size.characters,
      utf8Bytes: size.bytes,
    };
  }
  return JSON.stringify(
    {
      format: "noodlepip.diagnostics",
      version: 1,
      appVersion: /^\d+\.\d+\.\d+$/.test(input.appVersion)
        ? input.appVersion
        : "unknown",
      platform: oneOf(platforms, input.platform),
      storagePhase: input.phase,
      bundled: contentInventory(),
      library,
      offline: offlineSummary(input.offline),
    },
    null,
    2,
  );
}
