import { describe, expect, it } from "vitest";
import {
  activeIndex,
  angleFromFront,
  cylinderRadius,
  faceAngle,
  momentumTarget,
  rotationToFront,
  snapRotation,
} from "../../../../src/frontend/sections/projects/carousel";

describe("face layout", () => {
  it("spaces faces evenly around the circle", () => {
    expect([0, 1, 2, 3].map((i) => faceAngle(i, 4))).toEqual([0, 90, 180, 270]);
  });

  it.each([3, 4, 6, 10])("gives %i faces a radius where neighbours never overlap", (count) => {
    const width = 288;
    const gap = 32;
    const r = cylinderRadius(count, width, gap);
    // Faces are flat panels tangent at distance r, i.e. the sides of a regular polygon
    // with apothem r. Each side must fit one face plus the gap.
    const side = 2 * r * Math.tan(Math.PI / count);
    expect(side).toBeGreaterThanOrEqual(width + gap - 1e-6);
  });

  it("has no radius below the minimum face count", () => {
    expect(cylinderRadius(2, 288, 32)).toBe(0);
  });
});

describe("activeIndex", () => {
  it("is the face at the front", () => {
    expect(activeIndex(0, 4)).toBe(0);
    expect(activeIndex(-90, 4)).toBe(1);
    expect(activeIndex(90, 4)).toBe(3);
  });

  it("wraps for many turns in either direction", () => {
    expect(activeIndex(-90 - 360 * 5, 4)).toBe(1);
    expect(activeIndex(90 + 360 * 7, 4)).toBe(3);
  });

  it("picks the nearest face mid-rotation", () => {
    expect(activeIndex(-50, 4)).toBe(1);
    expect(activeIndex(-40, 4)).toBe(0);
  });
});

describe("snapping and momentum", () => {
  it("snaps to the nearest face", () => {
    expect(snapRotation(-50, 4)).toBe(-90);
    expect(snapRotation(44, 4)).toBe(0);
  });

  it("coasts further with a fast flick and always lands on a face", () => {
    const slow = momentumTarget(0, -100, 4);
    const fast = momentumTarget(0, -1500, 4);
    expect(Math.abs(fast)).toBeGreaterThan(Math.abs(slow));
    expect(Number.isInteger(fast / 90)).toBe(true);
  });
});

describe("rotationToFront", () => {
  it("takes the shortest way round", () => {
    // From face 0, face 3 is one step backwards, not three forwards.
    expect(rotationToFront(0, 3, 4)).toBe(90);
    expect(rotationToFront(0, 1, 4)).toBe(-90);
  });

  it("works from any accumulated rotation", () => {
    const r = rotationToFront(-720 - 90, 2, 4); // currently showing face 1, two turns in
    expect(activeIndex(r, 4)).toBe(2);
    expect(Math.abs(r - (-810))).toBeLessThanOrEqual(180);
  });
});

describe("angleFromFront", () => {
  it("is 0 for the front face and 180 for the back face", () => {
    expect(angleFromFront(0, 0, 4)).toBe(0);
    expect(angleFromFront(0, 2, 4)).toBe(180);
    expect(angleFromFront(-90, 1, 4)).toBe(0);
  });
});
