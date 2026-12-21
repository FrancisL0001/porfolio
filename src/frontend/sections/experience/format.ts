import type { MonthString } from "../../data/experiences";

const monthFormat = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" });

/** "2026-05" → "May 2026". UTC so the month never shifts with the visitor's timezone. */
export function formatMonth(month: MonthString): string {
  const [year, m] = month.split("-").map(Number) as [number, number];
  return monthFormat.format(new Date(Date.UTC(year, m - 1, 1)));
}

export function formatRange(start: MonthString, end: MonthString | null): string {
  return `${formatMonth(start)} – ${end ? formatMonth(end) : "Present"}`;
}
