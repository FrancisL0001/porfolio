import { describe, expect, it } from "vitest";
import { DEPTH_PX, cardPose, focusFromProgress } from "../../../../src/frontend/sections/experience/pose";

describe("cardPose", () => {
  it("puts the focused card at the camera plane, centered and fully visible", () => {
    expect(cardPose(2, 2)).toEqual({ z: 0, x: 0, opacity: 1 });
  });

  it("pushes cards ahead further away and dims them", () => {
    const next = cardPose(3, 2);
    const later = cardPose(4, 2);
    expect(next.z).toBe(-DEPTH_PX);
    expect(later.z).toBeLessThan(next.z);
    expect(later.opacity).toBeLessThan(next.opacity);
  });

  it("moves passed cards toward the viewer and fades them out quickly", () => {
    const passed = cardPose(1, 1.5);
    expect(passed.z).toBeGreaterThan(0);
    expect(passed.opacity).toBeLessThan(cardPose(2, 1.5).opacity);
    expect(cardPose(0, 1).opacity).toBe(0);
  });

  it("keeps opacity within [0, 1] for any distance", () => {
    for (const focus of [-5, 0, 0.3, 7, 50]) {
      const { opacity } = cardPose(3, focus);
      expect(opacity).toBeGreaterThanOrEqual(0);
      expect(opacity).toBeLessThanOrEqual(1);
    }
  });

  it("alternates sides so cards do not stack directly behind each other", () => {
    expect(Math.sign(cardPose(1, 0).x)).toBe(-Math.sign(cardPose(2, 0).x));
  });
});

describe("focusFromProgress", () => {
  it("maps scroll progress onto card indices", () => {
    expect(focusFromProgress(0, 4)).toBe(0);
    expect(focusFromProgress(0.5, 5)).toBe(2);
    expect(focusFromProgress(1, 4)).toBe(3);
  });

  it("clamps out-of-range progress (overscroll)", () => {
    expect(focusFromProgress(-0.2, 4)).toBe(0);
    expect(focusFromProgress(1.3, 4)).toBe(3);
  });

  it("handles a single card or none", () => {
    expect(focusFromProgress(0.7, 1)).toBe(0);
    expect(focusFromProgress(0.7, 0)).toBe(0);
  });
});
