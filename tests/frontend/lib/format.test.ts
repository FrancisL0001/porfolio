import { describe, expect, it } from "vitest";
import { formatMonth, formatRange } from "../../../src/frontend/lib/format";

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
