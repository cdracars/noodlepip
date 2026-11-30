import { ideaTopics } from "./catalog.ts";
import type { Library } from "./library.ts";
import { formatLocaleDate } from "./locale-dates.ts";
import { parseSearchPresets, type SearchPreset } from "./search-presets.ts";

export interface LearningEvent {
  ideaId: string;
  learnedAt: number;
}
export interface LearningPreferences {
  hiddenTopics: string[];
  dailyGoal: 3 | 5 | 10;
  readerSize: "standard" | "large" | "largest";
  followAlongHighlight: boolean;
  pinnedCollectionIds: string[];
  language: "system" | "en" | "es";
  searchPresets: SearchPreset[];
  planMode: "ideas" | "minutes";
  readingMinutes: 5 | 10 | 15;
  readerSurface: "paper" | "white" | "dark";
}
export const learningEventLimit = 1000;
export const defaultLearningPreferences = (): LearningPreferences => ({
  hiddenTopics: [],
  dailyGoal: 5,
  readerSize: "standard",
  followAlongHighlight: true,
  pinnedCollectionIds: [],
  language: "system",
  searchPresets: [],
  planMode: "ideas",
  readingMinutes: 5,
  readerSurface: "paper",
});

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
export function parseLearningPreferences(
  value: unknown,
  version: 5 | 6 | 7 | 8 | 9 | 10 = 10,
): LearningPreferences {
  if (
    version < 10 &&
    record(value) &&
    ["planMode", "readingMinutes", "readerSurface"].some((key) => key in value)
  )
    throw new Error(
      "These reading controls require library version 10. Your stored data was kept.",
    );
  if (version < 9 && record(value) && "searchPresets" in value)
    throw new Error(
      "Saved search presets require library version 9. Your stored data was kept.",
    );
  if (version < 8 && record(value) && "language" in value)
    throw new Error(
      "Navigation language requires library version 8. Your stored data was kept.",
    );
  if (version < 7 && record(value) && "pinnedCollectionIds" in value)
    throw new Error(
      "Pinned collections require library version 7. Your stored data was kept.",
    );
  if (version === 5 && record(value) && "followAlongHighlight" in value)
    throw new Error(
      "Follow-along highlighting requires library version 6. Your stored data was kept.",
    );
  if (
    !record(value) ||
    (version >= 10 &&
      ((value.planMode !== "ideas" && value.planMode !== "minutes") ||
        (value.readingMinutes !== 5 &&
          value.readingMinutes !== 10 &&
          value.readingMinutes !== 15) ||
        (value.readerSurface !== "paper" &&
          value.readerSurface !== "white" &&
          value.readerSurface !== "dark"))) ||
    (version >= 8 &&
      value.language !== "system" &&
      value.language !== "en" &&
      value.language !== "es") ||
    !Array.isArray(value.hiddenTopics) ||
    value.hiddenTopics.length > ideaTopics.length ||
    value.hiddenTopics.some(
      (topic: unknown) =>
        typeof topic !== "string" ||
        !ideaTopics.some((known) => known === topic),
    ) ||
    new Set(value.hiddenTopics).size !== value.hiddenTopics.length ||
    (value.dailyGoal !== 3 &&
      value.dailyGoal !== 5 &&
      value.dailyGoal !== 10) ||
    (value.readerSize !== "standard" &&
      value.readerSize !== "large" &&
      value.readerSize !== "largest") ||
    (version >= 6 && typeof value.followAlongHighlight !== "boolean") ||
    (version >= 7 &&
      (!Array.isArray(value.pinnedCollectionIds) ||
        value.pinnedCollectionIds.length > 3 ||
        value.pinnedCollectionIds.some(
          (id: unknown) => typeof id !== "string",
        ) ||
        new Set(value.pinnedCollectionIds).size !==
          value.pinnedCollectionIds.length))
  )
    throw new Error(
      "This library has invalid learning preferences. Your stored data was kept.",
    );
  const topics = value.hiddenTopics;
  return {
    hiddenTopics: ideaTopics.filter((topic) => topics.includes(topic)),
    dailyGoal: value.dailyGoal,
    readerSize: value.readerSize,
    followAlongHighlight: version === 5 || value.followAlongHighlight === true,
    pinnedCollectionIds:
      version >= 7 && Array.isArray(value.pinnedCollectionIds)
        ? [...value.pinnedCollectionIds]
        : [],
    language:
      version >= 8 && value.language === "en"
        ? "en"
        : version >= 8 && value.language === "es"
          ? "es"
          : "system",
    searchPresets: version >= 9 ? parseSearchPresets(value.searchPresets) : [],
    planMode:
      version >= 10 && value.planMode === "minutes" ? "minutes" : "ideas",
    readingMinutes:
      version >= 10 && value.readingMinutes === 10
        ? 10
        : version >= 10 && value.readingMinutes === 15
          ? 15
          : 5,
    readerSurface:
      version >= 10 && value.readerSurface === "white"
        ? "white"
        : version >= 10 && value.readerSurface === "dark"
          ? "dark"
          : "paper",
  };
}
export function parseLearningEvents(
  value: unknown,
  readIds: readonly string[],
): LearningEvent[] {
  if (
    !Array.isArray(value) ||
    value.length > Math.min(learningEventLimit, readIds.length)
  )
    throw new Error(
      "This library has invalid dated learning history. Your stored data was kept.",
    );
  const seen = new Set<string>();
  const result: LearningEvent[] = [];
  for (const event of value) {
    if (
      !record(event) ||
      typeof event.ideaId !== "string" ||
      !readIds.includes(event.ideaId) ||
      seen.has(event.ideaId) ||
      typeof event.learnedAt !== "number" ||
      !Number.isSafeInteger(event.learnedAt) ||
      event.learnedAt < 0 ||
      event.learnedAt > 8_640_000_000_000_000
    )
      throw new Error(
        "This library has invalid dated learning history. Your stored data was kept.",
      );
    seen.add(event.ideaId);
    result.push({ ideaId: event.ideaId, learnedAt: event.learnedAt });
  }
  return result.sort((a, b) =>
    a.ideaId < b.ideaId ? -1 : a.ideaId > b.ideaId ? 1 : 0,
  );
}

function deviceDate(now: number): Date {
  if (!Number.isSafeInteger(now) || now < 0 || now > 8_640_000_000_000_000)
    throw new Error(
      "Your device clock could not be used for learning history.",
    );
  return new Date(now);
}
function dayKey(date: Date): string {
  return `${String(date.getFullYear()).padStart(4, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function learningDays(
  library: Library,
  now: number,
  count = 7,
  locale?: string,
) {
  const current = deviceDate(now);
  if (!Number.isInteger(count) || count < 1 || count > 366)
    throw new Error(
      "Choose between 1 and 366 calendar days of learning history.",
    );
  const groups = new Map<string, LearningEvent[]>();
  for (const event of library.learningEvents) {
    const key = dayKey(new Date(event.learnedAt));
    groups.set(key, [...(groups.get(key) ?? []), event]);
  }
  return Array.from({ length: count }, (_, index) => {
    // Calendar construction, not subtracting 24h, keeps local dates correct across DST.
    const date = new Date(
      current.getFullYear(),
      current.getMonth(),
      current.getDate() - index,
    );
    const day = dayKey(date);
    const events = [...(groups.get(day) ?? [])].sort(
      (a, b) =>
        a.learnedAt - b.learnedAt ||
        (a.ideaId < b.ideaId ? -1 : a.ideaId > b.ideaId ? 1 : 0),
    );
    return {
      day,
      label: formatLocaleDate(date.getTime(), locale, "history"),
      count: events.length,
      ideaIds: events.map((event) => event.ideaId),
    };
  });
}
export function learningSummary(library: Library, now: number) {
  const todayCount = learningDays(library, now, 1)[0].count;
  return {
    todayCount,
    goal: library.preferences.dailyGoal,
    remaining: Math.max(0, library.preferences.dailyGoal - todayCount),
    totalDated: library.learningEvents.length,
    totalUndated: library.readIds.length - library.learningEvents.length,
  };
}

export function setDailyGoal(library: Library, goal: number): Library {
  if (goal !== 3 && goal !== 5 && goal !== 10)
    throw new Error("Choose a daily goal of 3, 5 or 10 ideas.");
  return library.preferences.dailyGoal === goal
    ? library
    : { ...library, preferences: { ...library.preferences, dailyGoal: goal } };
}
export function setHiddenTopics(
  library: Library,
  topics: readonly string[],
): Library {
  if (topics.some((topic) => !ideaTopics.some((known) => known === topic)))
    throw new Error("Choose an available learning topic.");
  const hiddenTopics = ideaTopics.filter((topic) => topics.includes(topic));
  return JSON.stringify(hiddenTopics) ===
    JSON.stringify(library.preferences.hiddenTopics)
    ? library
    : { ...library, preferences: { ...library.preferences, hiddenTopics } };
}
export function setReaderSize(library: Library, size: string): Library {
  if (size !== "standard" && size !== "large" && size !== "largest")
    throw new Error("Choose a standard, large or largest reader size.");
  return library.preferences.readerSize === size
    ? library
    : { ...library, preferences: { ...library.preferences, readerSize: size } };
}

export function setFollowAlongHighlight(
  library: Library,
  enabled: boolean,
): Library {
  if (typeof enabled !== "boolean")
    throw new Error("Choose whether spoken-word highlighting is on or off.");
  return library.preferences.followAlongHighlight === enabled
    ? library
    : {
        ...library,
        preferences: { ...library.preferences, followAlongHighlight: enabled },
      };
}
