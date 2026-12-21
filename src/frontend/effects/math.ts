/** Pure math behind pointer effects. No DOM, no React: tested directly. */

export interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface Point {
  x: number;
  y: number;
}

export function clamp(value: number, min: number, max: number): number {
  // `+ 0` normalizes -0 so callers never see a signed zero.
  return Math.min(max, Math.max(min, value)) + 0;
}

/**
 * Offset that pulls an element toward the pointer.
 * Zero at the center; bounded by `strength × half-size` on each axis.
 */
export function magneticOffset(pointer: Point, rect: Rect, strength: number): Point {
  const halfW = rect.width / 2;
  const halfH = rect.height / 2;
  const dx = clamp(pointer.x - (rect.left + halfW), -halfW, halfW);
  const dy = clamp(pointer.y - (rect.top + halfH), -halfH, halfH);
  return { x: dx * strength + 0, y: dy * strength + 0 };
}

/**
 * Tilt (degrees) from pointer velocity (px/s). Moving right tilts the right edge
 * away (positive rotateY); moving down tilts the bottom edge away (negative rotateX).
 */
export function tiltFromVelocity(
  velocity: Point,
  maxDeg: number,
  sensitivity: number,
): { rotateX: number; rotateY: number } {
  return {
    rotateX: clamp(-velocity.y * sensitivity, -maxDeg, maxDeg),
    rotateY: clamp(velocity.x * sensitivity, -maxDeg, maxDeg),
  };
}
