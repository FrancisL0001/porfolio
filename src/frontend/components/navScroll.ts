/** Pure scroll logic for the navbar: which section is being read, and whether the bar is shown. */

export interface SectionTop {
  id: string;
  /** Distance from the viewport top to the section's top edge (negative once scrolled past). */
  top: number;
}

/**
 * The section whose top has crossed the reading line (a fraction down the viewport).
 * Null above the first section (the hero). At the bottom of the page the last section
 * wins, since a short final section may never reach the line.
 */
export function activeSectionId(sections: readonly SectionTop[], readingLine: number, atBottom: boolean): string | null {
  if (atBottom && sections.length > 0) return sections[sections.length - 1]?.id ?? null;
  let active: string | null = null;
  for (const section of sections) {
    if (section.top <= readingLine) active = section.id;
  }
  return active;
}

/** Always shown within this many pixels of the top. */
export const TOP_ZONE = 80;
/** Scroll distance, in one direction, needed to hide or reveal: ignores trackpad jitter. */
export const SCROLL_THRESHOLD = 12;

export interface NavVisibility {
  visible: boolean;
  /** The turning point the threshold is measured from. */
  anchor: number;
}

export function nextNavVisibility({ visible, anchor }: NavVisibility, y: number): NavVisibility {
  if (y < TOP_ZONE) return { visible: true, anchor: y };
  if (visible) {
    if (y - anchor > SCROLL_THRESHOLD) return { visible: false, anchor: y };
    return { visible, anchor: Math.min(anchor, y) }; // scrolling up while shown moves the turning point
  }
  if (anchor - y > SCROLL_THRESHOLD) return { visible: true, anchor: y };
  return { visible, anchor: Math.max(anchor, y) };
}
