import { describe, expect, it } from "vitest";
import { nextTabIndex } from "../../../../src/frontend/sections/skills/tabs";

describe("nextTabIndex", () => {
  it("moves right and left, wrapping at the ends", () => {
    expect(nextTabIndex(0, "ArrowRight", 5)).toBe(1);
    expect(nextTabIndex(4, "ArrowRight", 5)).toBe(0);
    expect(nextTabIndex(0, "ArrowLeft", 5)).toBe(4);
  });

  it("jumps to first and last with Home and End", () => {
    expect(nextTabIndex(3, "Home", 5)).toBe(0);
    expect(nextTabIndex(1, "End", 5)).toBe(4);
  });

  it("ignores unrelated keys and empty lists", () => {
    expect(nextTabIndex(2, "Enter", 5)).toBeNull();
    expect(nextTabIndex(2, "ArrowDown", 5)).toBeNull();
    expect(nextTabIndex(0, "ArrowRight", 0)).toBeNull();
  });
});
