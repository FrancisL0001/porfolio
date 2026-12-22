/**
 * Keyframes for a "water spreading on the ground" reveal: a smooth, irregular blob that
 * grows from a point until it covers the viewport, its edge slowly undulating as it goes.
 *
 * Every frame is an SVG path with the same command structure (M, N cubic curves, Z), which
 * is what lets the browser interpolate `clip-path: path()` smoothly between them.
 */

export interface Point {
  x: number;
  y: number;
}

export interface WaterOptions {
  /** Points around the edge; more means a busier outline. */
  points?: number;
  /** Keyframes; the browser interpolates between them. */
  frames?: number;
  /** Edge irregularity as a fraction of the radius (0 = circle). */
  wobble?: number;
  /** Seed for the shape, so a given seed always produces the same spill. */
  seed?: number;
}

/** Small deterministic PRNG (mulberry32). */
function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const easeInOutSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;
// Mostly eased, with a little linear growth so the spill never stalls (and shrinks with the wobble) at the end.
const spread = (t: number) => 0.7 * easeInOutSine(t) + 0.3 * t;
const round = (n: number) => Math.round(n * 10) / 10;

/** Closed Catmull-Rom spline through the points, as cubic Béziers. */
function smoothPath(points: Point[]): string {
  const n = points.length;
  const at = (i: number) => points[((i % n) + n) % n] as Point;
  let d = `M${round(at(0).x)} ${round(at(0).y)}`;
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += ` C${round(c1.x)} ${round(c1.y)} ${round(c2.x)} ${round(c2.y)} ${round(p2.x)} ${round(p2.y)}`;
  }
  return `${d} Z`;
}

/** Distance from the origin to the farthest viewport corner: the spill must pass it. */
export function farthestCorner(origin: Point, width: number, height: number): number {
  return Math.max(...[0, width].flatMap((x) => [0, height].map((y) => Math.hypot(x - origin.x, y - origin.y))));
}

export function waterFrames(origin: Point, width: number, height: number, options: WaterOptions = {}): string[] {
  const { points = 12, frames = 24, wobble = 0.14, seed = 1 } = options;
  const rand = random(seed);
  // Each edge point drifts with two slow waves of its own, so the outline undulates.
  const edge = Array.from({ length: points }, (_, i) => ({
    angle: ((i + (rand() - 0.5) * 0.5) / points) * Math.PI * 2,
    phase1: rand() * Math.PI * 2,
    phase2: rand() * Math.PI * 2,
    speed: 0.8 + rand() * 0.8,
  }));
  // Sized so that even the most indented point, and the curve between points, ends past the corner.
  const finalRadius = (farthestCorner(origin, width, height) / (1 - wobble)) * 1.08;

  return Array.from({ length: frames }, (_, f) => {
    const t = f / (frames - 1);
    const radius = finalRadius * spread(t);
    return smoothPath(
      edge.map(({ angle, phase1, phase2, speed }) => {
        const noise = 0.65 * Math.sin(phase1 + t * speed * Math.PI * 2) + 0.35 * Math.sin(phase2 - t * 3.1);
        const r = radius * (1 + wobble * noise);
        return { x: origin.x + r * Math.cos(angle), y: origin.y + r * Math.sin(angle) };
      }),
    );
  });
}
