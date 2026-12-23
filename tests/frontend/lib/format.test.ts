import { describe, expect, it } from "vitest";
import { formatMonth, formatRange, formatStudyRange } from "../../../src/frontend/lib/format";

describe("formatMonth", () => {
  it.each([
    ["2026-05", "May 2026"],
    ["2025-01", "Jan 2025"],
    ["2025-12", "Dec 2025"],
  ])("%s → %s", (input, expected) => {
    expect(formatMonth(input)).toBe(expected);
  });
});

describe("formatRange", () => {
  it("shows Present for ongoing roles", () => {
    expect(formatRange("2026-12", null)).toBe("Dec 2026 – Present");
  });

  it("shows both ends for finished roles", () => {
    expect(formatRange("2026-05", "2026-08")).toBe("May 2026 – Aug 2026");
  });

  it("collapses a single-month range", () => {
    expect(formatRange("2026-05", "2026-05")).toBe("May 2026");
  });
});

describe("formatStudyRange", () => {
  const now = new Date(Date.UTC(2026, 11, 23)); // Dec 2026

  it("marks a future end as expected", () => {
    expect(formatStudyRange("2023-09", "2027-05", now)).toBe("Sep 2023 – Expected May 2027");
  });

  it("still says expected during the end month itself", () => {
    expect(formatStudyRange("2023-09", "2026-12", now)).toBe("Sep 2023 – Expected Dec 2026");
  });

  it("is a plain range once the end month has passed", () => {
    expect(formatStudyRange("2022-09", "2026-11", now)).toBe("Sep 2022 – Nov 2026");
  });

  it("shows Present without an end", () => {
    expect(formatStudyRange("2026-01", null, now)).toBe("Jan 2026 – Present");
  });
});
