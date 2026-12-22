import { describe, expect, it } from "vitest";
import { farthestCorner, waterFrames, type Point } from "../../../src/frontend/theme/water";

const W = 1280;
const H = 800;

/** Parse "M x y C … Z" into its numbers, and the command letters (its structure). */
function parse(d: string) {
  return { commands: d.replace(/[^MCZ]/g, ""), numbers: d.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [] };
}

/** Sample every cubic segment of a frame densely: the actual outline, not just its anchors. */
function outline(d: string): Point[] {
  const n = parse(d).numbers;
  let start = { x: n[0] as number, y: n[1] as number };
  const samples: Point[] = [];
  for (let i = 2; i + 5 < n.length; i += 6) {
    const [c1x, c1y, c2x, c2y, x, y] = n.slice(i, i + 6) as [number, number, number, number, number, number];
    for (let s = 0; s <= 20; s++) {
      const t = s / 20;
      const u = 1 - t;
      samples.push({
        x: u ** 3 * start.x + 3 * u ** 2 * t * c1x + 3 * u * t ** 2 * c2x + t ** 3 * x,
        y: u ** 3 * start.y + 3 * u ** 2 * t * c1y + 3 * u * t ** 2 * c2y + t ** 3 * y,
      });
    }
    start = { x, y };
  }
  return samples;
}

const distances = (points: Point[], o: Point) => points.map((p) => Math.hypot(p.x - o.x, p.y - o.y));

describe("water reveal shape", () => {
  const origins: [string, Point][] = [
    ["navbar toggle", { x: 1180, y: 40 }],
    ["centre", { x: W / 2, y: H / 2 }],
    ["corner", { x: 0, y: 0 }],
  ];

  it.each(origins)("every frame has the same command structure (from the %s)", (_, origin) => {
    const frames = waterFrames(origin, W, H, { frames: 24, points: 12 });
    expect(frames).toHaveLength(24);
    const structure = parse(frames[0] as string).commands;
    expect(structure).toBe(`M${"C".repeat(12)}Z`);
    for (const frame of frames) expect(parse(frame).commands).toBe(structure);
  });

  it.each(origins)("starts as a point at the origin (the %s)", (_, origin) => {
    const max = Math.max(...distances(outline(waterFrames(origin, W, H)[0] as string), origin));
    expect(max).toBeLessThan(1);
  });

  it.each(origins)("ends covering the whole viewport, curves included (from the %s)", (_, origin) => {
    for (const seed of [1, 2, 3, 42, 999]) {
      const last = waterFrames(origin, W, H, { seed }).at(-1) as string;
      expect(Math.min(...distances(outline(last), origin))).toBeGreaterThan(farthestCorner(origin, W, H));
    }
  });

  it("grows steadily, never shrinking between frames", () => {
    const origin = { x: 1180, y: 40 };
    const mean = waterFrames(origin, W, H).map((d) => {
      const ds = distances(outline(d), origin);
      return ds.reduce((a, b) => a + b, 0) / ds.length;
    });
    for (let i = 1; i < mean.length; i++) expect(mean[i]).toBeGreaterThanOrEqual(mean[i - 1] as number);
  });

  it("is irregular, not a circle", () => {
    const origin = { x: W / 2, y: H / 2 };
    const mid = waterFrames(origin, W, H)[12] as string;
    const ds = distances(outline(mid), origin);
    const spread = (Math.max(...ds) - Math.min(...ds)) / Math.max(...ds);
    expect(spread).toBeGreaterThan(0.1);
  });

  it("is deterministic per seed and varies between seeds", () => {
    const origin = { x: 100, y: 100 };
    expect(waterFrames(origin, W, H, { seed: 7 })).toEqual(waterFrames(origin, W, H, { seed: 7 }));
    expect(waterFrames(origin, W, H, { seed: 7 })[10]).not.toEqual(waterFrames(origin, W, H, { seed: 8 })[10]);
  });

  it("measures the farthest corner from any origin", () => {
    expect(farthestCorner({ x: 0, y: 0 }, 300, 400)).toBe(500);
    expect(farthestCorner({ x: 300, y: 400 }, 300, 400)).toBe(500);
  });
});
