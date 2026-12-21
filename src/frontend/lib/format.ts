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
