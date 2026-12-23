/** Pure geometry for the experience flythrough. `focus` is the camera's position in card units. */

export const DEPTH_PX = 700; // distance between consecutive cards
export const DRIFT_PX = 90; // sideways offset per card of distance, alternating sides

export interface CardPose {
  z: number;
  x: number;
  opacity: number;
}

/**
 * Pose of card `index` when the camera is at `focus`.
 * Cards ahead (index > focus) recede and dim; cards behind fly past the camera and fade fast.
 */
export function cardPose(index: number, focus: number): CardPose {
  const distance = index - focus; // > 0: ahead, < 0: already passed
  const side = index % 2 === 0 ? -1 : 1;
  const opacity = distance >= 0 ? Math.max(0, 1 - distance * 0.45) : Math.max(0, 1 + distance * 2.5);
  return {
    z: -distance * DEPTH_PX + 0,
    x: side * Math.min(Math.abs(distance), 3) * DRIFT_PX + 0,
    opacity,
  };
}

/** Map scroll progress (0..1) to camera focus (0..count-1). */
export function focusFromProgress(progress: number, count: number): number {
  if (count <= 1) return 0;
  return Math.min(1, Math.max(0, progress)) * (count - 1);
}

/** The flythrough stage fills the screen: the track spans the middle band of the viewport. */
export function stageOnScreen(top: number, bottom: number, viewport: number): boolean {
  return viewport > 0 && top <= 0.4 * viewport && bottom >= 0.6 * viewport;
}
