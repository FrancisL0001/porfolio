/**
 * Pure timeline for the agentic build: which cursor visits which block, when,
 * and what everything looks like at time t. No DOM, no clock.
 *
 * Per block, a cursor: travels to its top-left corner, drags a wireframe box to
 * its bottom-right corner, releases; the block is then revealed while the cursor
 * moves on. After the last block every cursor leaves and fades out.
 */

export interface Point {
  x: number;
  y: number;
}

export interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export const TIMING = {
  travel: 380, // ms to fly to the next block
  draw: 260, // ms to drag the wireframe box
  reveal: 320, // ms for the block to appear
  stagger: 90, // ms between cursors starting
  exit: 450, // ms to leave after the work is done
  maxWork: 2200, // cap on the work phase, whatever the number of blocks
} as const;

export interface BlockTiming {
  cursor: number;
  /** Cursor arrives at the top-left corner; the box starts growing. */
  arrive: number;
  /** Box complete; the reveal starts. */
  drawn: number;
  /** Block fully visible. */
  revealed: number;
}

interface Segment {
  t0: number;
  t1: number;
  from: Point;
  to: Point;
  pressed: boolean;
}

export interface CursorTrack {
  start: Point;
  segments: Segment[];
  exitTo: Point;
}

export interface BuildPlan {
  blocks: BlockTiming[];
  cursors: CursorTrack[];
  /** Every block is fully revealed. */
  workEnd: number;
  /** Cursors are gone. */
  end: number;
}

export interface CursorFrame extends Point {
  opacity: number;
  pressed: boolean;
}

export interface BlockFrame {
  /** Wireframe box growth, 0..1 (top-left → bottom-right). */
  draw: number;
  /** Wireframe visibility, 0..1. */
  outline: number;
  /** Block visibility, 0..1. */
  reveal: number;
}

export interface Frame {
  cursors: CursorFrame[];
  blocks: BlockFrame[];
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const lerp = (a: Point, b: Point, t: number): Point => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const progress = (t: number, t0: number, t1: number) => (t1 <= t0 ? (t >= t1 ? 1 : 0) : clamp01((t - t0) / (t1 - t0)));

/** Where cursors appear when none are on screen yet: just outside the left and right edges, near the first block. */
export function spawnPoints(count: number, width: number, firstTop: number): Point[] {
  return Array.from({ length: count }, (_, i) => ({
    x: i % 2 === 0 ? -48 : width + 48,
    y: firstTop - 40 + Math.floor(i / 2) * 56,
  }));
}

/**
 * Plan a build of `rects` (root coordinates, document order) by cursors starting at `starts`.
 * Blocks are dealt round-robin; each cursor works through its share in order.
 * Timings shrink uniformly when needed so the work phase never exceeds TIMING.maxWork.
 */
export function planBuild(rects: readonly Rect[], starts: readonly Point[], width: number): BuildPlan {
  const count = Math.max(1, starts.length);
  const longestQueue = Math.ceil(rects.length / count);
  const perBlock = TIMING.travel + TIMING.draw;
  const naive = (count - 1) * TIMING.stagger + longestQueue * perBlock + TIMING.reveal;
  const k = rects.length === 0 ? 1 : Math.min(1, TIMING.maxWork / naive);
  const travel = TIMING.travel * k;
  const draw = TIMING.draw * k;
  const reveal = TIMING.reveal * k;
  const stagger = TIMING.stagger * k;

  const positions = Array.from({ length: count }, (_, i) => starts[i] ?? { x: -48, y: 0 });
  const clocks = Array.from({ length: count }, (_, i) => i * stagger);
  const cursors: CursorTrack[] = positions.map((start) => ({ start, segments: [], exitTo: start }));

  const blocks = rects.map((rect, index): BlockTiming => {
    const cursor = index % count;
    const track = cursors[cursor]!;
    const from = positions[cursor]!;
    const topLeft = { x: rect.left, y: rect.top };
    const bottomRight = { x: rect.left + rect.width, y: rect.top + rect.height };
    const arrive = clocks[cursor]! + travel;
    const drawn = arrive + draw;
    track.segments.push({ t0: clocks[cursor]!, t1: arrive, from, to: topLeft, pressed: false });
    track.segments.push({ t0: arrive, t1: drawn, from: topLeft, to: bottomRight, pressed: true });
    positions[cursor] = bottomRight;
    clocks[cursor] = drawn;
    return { cursor, arrive, drawn, revealed: drawn + reveal };
  });

  const workEnd = blocks.reduce((latest, b) => Math.max(latest, b.revealed), 0);
  // Leave the way they came: towards the nearer side edge, a little lower.
  cursors.forEach((track, i) => {
    const at = positions[i]!;
    track.exitTo = { x: at.x < width / 2 ? -64 : width + 64, y: at.y + 48 };
  });
  return { blocks, cursors, workEnd, end: workEnd + TIMING.exit };
}

/** Cursor position at the end of its work (before exiting). */
export function restingPoint(track: CursorTrack): Point {
  return track.segments.at(-1)?.to ?? track.start;
}

function cursorAt(track: CursorTrack, plan: BuildPlan, t: number): CursorFrame {
  const firstStart = track.segments[0]?.t0 ?? 0;
  const fadeIn = track.segments.length === 0 ? 1 : progress(t, firstStart, firstStart + TIMING.travel * 0.6);

  if (t >= plan.workEnd) {
    const e = progress(t, plan.workEnd, plan.end);
    return { ...lerp(restingPoint(track), track.exitTo, easeInOut(e)), opacity: 1 - e, pressed: false };
  }
  const segment = track.segments.find((s) => t < s.t1);
  if (!segment) return { ...restingPoint(track), opacity: 1, pressed: false };
  if (t < segment.t0) return { ...segment.from, opacity: fadeIn, pressed: false };
  const p = progress(t, segment.t0, segment.t1);
  const eased = segment.pressed ? easeOut(p) : easeInOut(p);
  return { ...lerp(segment.from, segment.to, eased), opacity: fadeIn, pressed: segment.pressed };
}

/** Everything's state at time t (ms since the plan started). */
export function frameAt(plan: BuildPlan, t: number): Frame {
  return {
    cursors: plan.cursors.map((track) => cursorAt(track, plan, t)),
    blocks: plan.blocks.map((b) => {
      const reveal = progress(t, b.drawn, b.revealed);
      return {
        draw: easeOut(progress(t, b.arrive, b.drawn)),
        outline: t < b.arrive ? 0 : 1 - reveal,
        reveal,
      };
    }),
  };
}
