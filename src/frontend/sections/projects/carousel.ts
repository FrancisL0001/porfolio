/**
 * Pure geometry for the cylinder carousel. `rotation` is the cylinder's rotateY in degrees.
 * Face i sits at angle i·step; it faces the viewer when rotation ≡ -i·step (mod 360).
 */

export const MIN_CYLINDER_FACES = 3;

export function stepDeg(count: number): number {
  return count > 0 ? 360 / count : 0;
}

export function faceAngle(index: number, count: number): number {
  return index * stepDeg(count);
}

/** Distance from axis to each face so neighbouring faces (plus `gap`) just touch, never overlap. */
export function cylinderRadius(count: number, faceWidth: number, gap: number): number {
  if (count < MIN_CYLINDER_FACES) return 0;
  return (faceWidth + gap) / 2 / Math.tan(Math.PI / count);
}

function mod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

/** Index of the face nearest the front, for any rotation (negative, many turns). */
export function activeIndex(rotation: number, count: number): number {
  if (count <= 0) return 0;
  return mod(Math.round(-rotation / stepDeg(count)), count) + 0;
}

/** Nearest rotation at which some face is exactly at the front. */
export function snapRotation(rotation: number, count: number): number {
  const step = stepDeg(count);
  return step === 0 ? 0 : Math.round(rotation / step) * step + 0;
}

/** Where a released drag should come to rest: coast along the velocity, then snap to a face. */
export function momentumTarget(rotation: number, velocityDegPerSec: number, count: number, coastSec = 0.25): number {
  return snapRotation(rotation + velocityDegPerSec * coastSec, count);
}

/** Rotation that brings `index` to the front from `rotation`, going the shortest way round. */
export function rotationToFront(rotation: number, index: number, count: number): number {
  const target = -faceAngle(index, count);
  const delta = mod(target - rotation + 180, 360) - 180;
  return rotation + delta + 0;
}

/** Angular distance (0..180) of face `index` from the front, for dimming side/back faces. */
export function angleFromFront(rotation: number, index: number, count: number): number {
  return Math.abs(mod(faceAngle(index, count) + rotation + 180, 360) - 180);
}
