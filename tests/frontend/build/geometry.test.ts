import { describe, expect, it } from "vitest";
import { isEngaged, localRect, visibleHeight } from "../../../src/frontend/build/geometry";

describe("local block rectangles", () => {
  it("is the offset from the root when the root is not transformed", () => {
    const r = localRect({ left: 130, top: 260, width: 50, height: 20 }, { left: 100, top: 200, width: 400, height: 900 }, 400);
    expect(r).toEqual({ left: 30, top: 60, width: 50, height: 20 });
  });

  it("undoes a scale on the root", () => {
    // Root laid out 400 wide, shown at half size: on-screen numbers are halved.
    const r = localRect({ left: 115, top: 230, width: 25, height: 10 }, { left: 100, top: 200, width: 200, height: 450 }, 400);
    expect(r).toEqual({ left: 30, top: 60, width: 50, height: 20 });
  });

  it("never produces NaN for a zero-size root", () => {
    const r = localRect({ left: 0, top: 0, width: 0, height: 0 }, { left: 0, top: 0, width: 0, height: 0 }, 0);
    for (const v of Object.values(r)) expect(Number.isFinite(v)).toBe(true);
  });
});

describe("visible height", () => {
  it("clips to the viewport", () => {
    expect(visibleHeight(-100, 300, 800)).toBe(300);
    expect(visibleHeight(500, 2000, 800)).toBe(300);
    expect(visibleHeight(900, 1200, 800)).toBe(0);
    expect(visibleHeight(-500, -10, 800)).toBe(0);
  });
});

describe("engagement", () => {
  const VH = 800;

  it("judges short sections by how much of them shows", () => {
    expect(isEngaged(300, 400, VH, false)).toBe(true); // 75% of it
    expect(isEngaged(200, 400, VH, false)).toBe(false); // half of it
  });

  it("judges tall sections by how much of the screen they fill", () => {
    expect(isEngaged(500, 5000, VH, false)).toBe(true); // 62% of the screen
    expect(isEngaged(400, 5000, VH, false)).toBe(false);
  });

  it("needs far less to stay engaged than to become engaged (no flicker on the edge)", () => {
    expect(isEngaged(300, 5000, VH, false)).toBe(false);
    expect(isEngaged(300, 5000, VH, true)).toBe(true);
    expect(isEngaged(100, 5000, VH, true)).toBe(false);
  });

  it("is never engaged with nothing visible or no size", () => {
    expect(isEngaged(0, 400, VH, true)).toBe(false);
    expect(isEngaged(100, 0, VH, false)).toBe(false);
    expect(isEngaged(100, 400, 0, false)).toBe(false);
  });
});
