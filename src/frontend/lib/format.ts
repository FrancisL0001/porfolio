import type { MonthString } from "../data/validate";

const monthFormat = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" });

/** "2026-05" → "May 2026". UTC so the month never shifts with the visitor's timezone. */
export function formatMonth(month: MonthString): string {
  const [year, m] = month.split("-").map(Number) as [number, number];
  return monthFormat.format(new Date(Date.UTC(year, m - 1, 1)));
}

/** "May 2026 – Aug 2026", "Dec 2026 – Present", or just "May 2026" when start and end match. */
export function formatRange(start: MonthString, end: MonthString | null): string {
  if (end === start) return formatMonth(start);
  return `${formatMonth(start)} – ${end ? formatMonth(end) : "Present"}`;
}

/** The current month as "YYYY-MM" (UTC, like formatMonth). */
export function monthOf(date: Date): MonthString {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

/**
 * Like formatRange, but an end month that has not passed yet reads as expected:
 * "Sep 2023 – Expected May 2027". It becomes a plain range once that month is over.
 */
export function formatStudyRange(start: MonthString, end: MonthString | null, now: Date = new Date()): string {
  if (end && end >= monthOf(now)) return `${formatMonth(start)} – Expected ${formatMonth(end)}`;
  return formatRange(start, end);
}
