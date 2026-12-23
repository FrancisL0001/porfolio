/**
 * Pure style for the "separate pages" feel: a section fades in and rises as it
 * enters, fades and recedes as it leaves.
 *
 * enter: 0 when the section's top is at the bottom of the screen, 1 when it reaches the top.
 * exit:  0 when the section's bottom is at the bottom of the screen, 1 when it reaches the top.
 */

export const ENTER_UNTIL = 0.5; // fully in once the top reaches mid-screen
export const EXIT_FROM = 0.45; // starts leaving once the bottom rises past 55% of the screen
export const MIN_SCALE = 0.95;
export const MAX_BLUR_PX = 6;
export const RISE_PX = 32;

export interface PageStyle {
  opacity: number;
  scale: number;
  y: number;
  blur: number;
  /** Shrink toward the edge that is still on screen, so tall sections do not jump. */
  origin: "top" | "bottom";
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (t: number) => t * t * (3 - 2 * t);

export function pageStyle(enter: number, exit: number): PageStyle {
  const inAmount = smooth(clamp01(enter / ENTER_UNTIL)); // 0 → 1 while entering
  const outAmount = smooth(clamp01((exit - EXIT_FROM) / (1 - EXIT_FROM))); // 0 → 1 while leaving
  const hidden = Math.max(1 - inAmount, outAmount);
  return {
    opacity: 1 - hidden,
    scale: 1 - (1 - MIN_SCALE) * hidden,
    y: (1 - inAmount) * RISE_PX,
    blur: hidden * MAX_BLUR_PX,
    origin: outAmount > 1 - inAmount ? "bottom" : "top",
  };
}
