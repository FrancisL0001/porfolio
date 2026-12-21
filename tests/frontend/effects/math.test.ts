import { describe, expect, it } from "vitest";
import { magneticOffset, tiltFromVelocity } from "../../../src/frontend/effects/math";

const rect = { left: 100, top: 100, width: 200, height: 100 }; // center (200, 150)

describe("magneticOffset", () => {
  it("is zero at the element's center", () => {
    expect(magneticOffset({ x: 200, y: 150 }, rect, 0.5)).toEqual({ x: 0, y: 0 });
  });

  it("scales with distance from center", () => {
    expect(magneticOffset({ x: 250, y: 125 }, rect, 0.5)).toEqual({ x: 25, y: -12.5 });
  });

  it("never exceeds strength × half-size, even for far-away pointers", () => {
    expect(magneticOffset({ x: 10_000, y: -10_000 }, rect, 0.5)).toEqual({ x: 50, y: -25 });
  });

  it("handles zero-size elements without NaN", () => {
    const offset = magneticOffset({ x: 5, y: 5 }, { left: 0, top: 0, width: 0, height: 0 }, 0.5);
    expect(offset).toEqual({ x: 0, y: 0 });
  });
});

describe("tiltFromVelocity", () => {
  it("gives zero tilt for zero velocity", () => {
    expect(tiltFromVelocity({ x: 0, y: 0 }, 10, 0.01)).toEqual({ rotateX: 0, rotateY: 0 });
  });

  it("follows the direction of motion", () => {
    const right = tiltFromVelocity({ x: 500, y: 0 }, 10, 0.01);
    const down = tiltFromVelocity({ x: 0, y: 500 }, 10, 0.01);
    expect(right.rotateY).toBeGreaterThan(0);
    expect(down.rotateX).toBeLessThan(0);
  });

  it("clamps to the max angle", () => {
    expect(tiltFromVelocity({ x: 1e6, y: -1e6 }, 12, 0.01)).toEqual({ rotateX: 12, rotateY: 12 });
  });
});
