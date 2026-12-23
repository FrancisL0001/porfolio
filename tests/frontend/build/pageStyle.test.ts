import { describe, expect, it } from "vitest";
import { MIN_SCALE, pageStyle } from "../../../src/frontend/build/pageStyle";

const steps = Array.from({ length: 51 }, (_, i) => i / 50);

describe("section transition style", () => {
  it("is fully clear while the section fills the reading area", () => {
    for (const exit of [0, 0.2, 0.45]) {
      expect(pageStyle(1, exit)).toEqual({ opacity: 1, scale: 1, y: 0, blur: 0, origin: "top" });
    }
    expect(pageStyle(0.5, 0)).toMatchObject({ opacity: 1, scale: 1, y: 0 });
  });

  it("fades in monotonically while entering", () => {
    let last = -1;
    for (const e of steps) {
      const { opacity } = pageStyle(e, 0);
      expect(opacity).toBeGreaterThanOrEqual(last);
      last = opacity;
    }
    expect(pageStyle(0, 0).opacity).toBe(0);
  });

  it("fades out monotonically while leaving, receding toward its still-visible bottom edge", () => {
    let last = 2;
    for (const x of steps) {
      const { opacity } = pageStyle(1, x);
      expect(opacity).toBeLessThanOrEqual(last);
      last = opacity;
    }
    const leaving = pageStyle(1, 0.8);
    expect(leaving.origin).toBe("bottom");
    expect(leaving.scale).toBeLessThan(1);
    expect(leaving.blur).toBeGreaterThan(0);
  });

  it("stays within its bounds", () => {
    for (const e of steps) {
      for (const x of steps) {
        const s = pageStyle(e, x);
        expect(s.opacity).toBeGreaterThanOrEqual(0);
        expect(s.opacity).toBeLessThanOrEqual(1);
        expect(s.scale).toBeGreaterThanOrEqual(MIN_SCALE);
        expect(s.scale).toBeLessThanOrEqual(1);
      }
    }
  });

  it("tolerates progress outside 0..1", () => {
    expect(pageStyle(3, -1)).toMatchObject({ opacity: 1, scale: 1 });
    expect(pageStyle(-1, 4).opacity).toBe(0);
  });
});
