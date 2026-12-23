import { describe, expect, it } from "vitest";
import { frameAt, planBuild, restingPoint, spawnPoints, TIMING, type Rect } from "../../../src/frontend/build/timeline";

const rect = (i: number): Rect => ({ left: 20 + (i % 3) * 200, top: 40 + i * 90, width: 180, height: 60 });
const rects = (n: number) => Array.from({ length: n }, (_, i) => rect(i));
const WIDTH = 800;

describe("build plan", () => {
  it("deals every block to exactly one cursor, round-robin", () => {
    const plan = planBuild(rects(7), spawnPoints(3, WIDTH, 0), WIDTH);
    expect(plan.blocks.map((b) => b.cursor)).toEqual([0, 1, 2, 0, 1, 2, 0]);
  });

  it("arrives, draws, then reveals each block, in order per cursor", () => {
    const plan = planBuild(rects(9), spawnPoints(4, WIDTH, 0), WIDTH);
    for (const b of plan.blocks) {
      expect(b.arrive).toBeGreaterThan(0);
      expect(b.drawn).toBeGreaterThan(b.arrive);
      expect(b.revealed).toBeGreaterThan(b.drawn);
    }
    for (let c = 0; c < 4; c++) {
      const mine = plan.blocks.filter((b) => b.cursor === c);
      for (let i = 1; i < mine.length; i++) expect(mine[i]!.arrive).toBeGreaterThanOrEqual(mine[i - 1]!.drawn);
    }
  });

  it("keeps the work phase under the cap however many blocks there are", () => {
    for (const n of [1, 5, 12, 40, 200]) {
      for (const cursors of [1, 2, 4]) {
        const plan = planBuild(rects(n), spawnPoints(cursors, WIDTH, 0), WIDTH);
        expect(plan.workEnd).toBeLessThanOrEqual(TIMING.maxWork + 1e-6);
        expect(plan.end).toBe(plan.workEnd + TIMING.exit);
      }
    }
  });

  it("has nothing to animate without blocks", () => {
    const plan = planBuild([], spawnPoints(2, WIDTH, 0), WIDTH);
    expect(plan.blocks).toEqual([]);
    expect(plan.workEnd).toBe(0);
  });

  it("spawns cursors outside the left and right edges", () => {
    const points = spawnPoints(4, WIDTH, 100);
    expect(points.filter((p) => p.x < 0)).toHaveLength(2);
    expect(points.filter((p) => p.x > WIDTH)).toHaveLength(2);
  });
});

describe("build frames", () => {
  const plan = planBuild(rects(6), spawnPoints(2, WIDTH, 0), WIDTH);

  it("shows nothing before a cursor arrives, and everything at the end of the work", () => {
    const first = frameAt(plan, 0);
    for (const b of first.blocks) expect(b).toEqual({ draw: 0, outline: 0, reveal: 0 });
    const done = frameAt(plan, plan.workEnd);
    for (const b of done.blocks) {
      expect(b.reveal).toBe(1);
      expect(b.outline).toBe(0);
    }
  });

  it("puts the cursor on the block's corner when the wireframe starts, and the box before the reveal", () => {
    const b = plan.blocks[0]!;
    const at = frameAt(plan, b.arrive);
    expect(at.cursors[b.cursor]).toMatchObject({ x: rect(0).left, y: rect(0).top });
    const mid = frameAt(plan, (b.arrive + b.drawn) / 2);
    expect(mid.blocks[0]!.draw).toBeGreaterThan(0);
    expect(mid.blocks[0]!.outline).toBe(1);
    expect(mid.blocks[0]!.reveal).toBe(0);
    expect(mid.cursors[b.cursor]!.pressed).toBe(true); // dragging the box
  });

  it("ends the drag on the block's bottom-right corner", () => {
    const b = plan.blocks[0]!;
    const r = rect(0);
    expect(frameAt(plan, b.drawn).cursors[b.cursor]).toMatchObject({ x: r.left + r.width, y: r.top + r.height });
  });

  it("reveals each block monotonically", () => {
    for (let i = 0; i < plan.blocks.length; i++) {
      let last = 0;
      for (let t = 0; t <= plan.end; t += 10) {
        const reveal = frameAt(plan, t).blocks[i]!.reveal;
        expect(reveal).toBeGreaterThanOrEqual(last);
        last = reveal;
      }
    }
  });

  it("has every cursor leave and fade out after the work", () => {
    const end = frameAt(plan, plan.end);
    end.cursors.forEach((c, i) => {
      expect(c.opacity).toBe(0);
      const resting = restingPoint(plan.cursors[i]!);
      expect(c.x === resting.x && c.y === resting.y).toBe(false);
    });
  });
});
