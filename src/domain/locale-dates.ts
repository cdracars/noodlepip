import { resolveFormattingLocale } from "./locale.ts";

export type LocaleDateStyle = "history" | "month" | "due";
const months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const validInstant = (instant: number) =>
  Number.isSafeInteger(instant) && Math.abs(instant) <= 8_640_000_000_000_000;

export function formatLocaleDate(
  instant: number,
  locale: unknown,
  style: LocaleDateStyle,
): string {
  if (!validInstant(instant)) return "Date unavailable.";
  const options: Intl.DateTimeFormatOptions =
    style === "month"
      ? { month: "long", year: "numeric" }
      : style === "history"
        ? { weekday: "short", month: "short", day: "numeric" }
        : { dateStyle: "short", timeStyle: "short" };
  for (const choice of new Set([
    resolveFormattingLocale("system", locale),
    "en",
  ])) {
    try {
      const result = new Intl.DateTimeFormat(choice, {
        ...options,
        calendar: "gregory",
      }).format(instant);
      if (result.trim()) return result;
    } catch {
      // An unavailable locale or Intl implementation must leave readable text.
    }
  }
  const date = new Date(instant);
  if (style === "month")
    return `${months[date.getMonth()]} ${date.getFullYear()}`;
  if (style === "history")
    return `${weekdays[date.getDay()]}, ${months[date.getMonth()].slice(0, 3)} ${date.getDate()}`;
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())} (local time)`;
}

export function formatRelativeDate(
  instant: number,
  now: number,
  locale: unknown,
): string {
  if (!validInstant(instant) || !validInstant(now)) return "Date unavailable.";
  const days = calendarDay(instant) - calendarDay(now);
  if (!Number.isFinite(days)) return "Date unavailable.";
  for (const choice of new Set([
    resolveFormattingLocale("system", locale),
    "en",
  ])) {
    try {
      const result = new Intl.RelativeTimeFormat(choice, {
        numeric: "auto",
      }).format(days, "day");
      if (result.trim()) return result;
    } catch {
      // Calendar-relative English fallback does not depend on a 24-hour day.
    }
  }
  if (days === 0) return "today";
  if (days === -1) return "yesterday";
  if (days === 1) return "tomorrow";
  return days < 0 ? `${-days} days ago` : `in ${days} days`;
}

function calendarDay(instant: number): number {
  const local = new Date(instant);
  const calendar = new Date(0);
  calendar.setUTCFullYear(
    local.getFullYear(),
    local.getMonth(),
    local.getDate(),
  );
  calendar.setUTCHours(0, 0, 0, 0);
  return calendar.getTime() / 86_400_000;
}
