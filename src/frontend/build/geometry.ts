/** Pure layout helpers for the agentic build and section transitions. */
import type { Rect } from "./timeline";

/**
 * A block's rectangle in its root's own coordinates, from two on-screen rectangles.
 * Dividing by the root's on-screen scale undoes transforms on the root (the section
 * fade's scale, a flythrough card's perspective), so cursors drawn inside the root
 * land on the block whatever the root is doing.
 */
export function localRect(block: Rect, root: Rect, rootLayoutWidth: number): Rect {
  const scale = rootLayoutWidth > 0 && root.width > 0 ? root.width / rootLayoutWidth : 1;
  return {
    left: (block.left - root.left) / scale,
    top: (block.top - root.top) / scale,
    width: block.width / scale,
    height: block.height / scale,
  };
}

/** Pixels of [top, bottom) inside a viewport of the given height. */
export function visibleHeight(top: number, bottom: number, viewport: number): number {
  return Math.max(0, Math.min(bottom, viewport) - Math.max(top, 0));
}

/**
 * Is a section engaged (the visitor is looking at it)? Tall sections are judged on
 * how much of the screen they fill, short ones on how much of them is showing.
 * Leaving takes much less than entering, so a section on the edge does not flicker.
 */
export function isEngaged(visible: number, height: number, viewport: number, wasEngaged: boolean): boolean {
  if (height <= 0 || viewport <= 0 || visible <= 0) return false;
  const needed = wasEngaged ? Math.min(0.25 * viewport, 0.3 * height) : Math.min(0.6 * viewport, 0.7 * height);
  return visible >= needed;
}
