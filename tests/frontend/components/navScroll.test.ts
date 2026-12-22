import { describe, expect, it } from "vitest";
import {
  activeSectionId,
  nextNavVisibility,
  SCROLL_THRESHOLD,
  TOP_ZONE,
  type NavVisibility,
} from "../../../src/frontend/components/navScroll";

const layout = (tops: number[]) => tops.map((top, i) => ({ id: `s${i}`, top }));

describe("active section", () => {
  it("is none while every section is still below the reading line (the hero)", () => {
    expect(activeSectionId(layout([500, 1200, 2000]), 300, false)).toBeNull();
  });

  it("is the last section whose top has crossed the reading line", () => {
    expect(activeSectionId(layout([-900, 120, 800]), 300, false)).toBe("s1");
    expect(activeSectionId(layout([-900, 300, 800]), 300, false)).toBe("s1"); // exactly on the line
    expect(activeSectionId(layout([-1900, -700, -10]), 300, false)).toBe("s2");
  });

  it("is the last section at the bottom of the page, even if it never reached the line", () => {
    expect(activeSectionId(layout([-900, 100, 500]), 300, true)).toBe("s2");
  });

  it("handles a page without sections", () => {
    expect(activeSectionId([], 300, true)).toBeNull();
  });
});

/** Feed a sequence of scroll positions through the state machine; returns visibility after each. */
function scrollThrough(ys: number[], start: NavVisibility = { visible: true, anchor: 0 }) {
  let state = start;
  return ys.map((y) => (state = nextNavVisibility(state, y)).visible);
}

describe("navbar visibility", () => {
  it("stays visible near the top whatever the direction", () => {
    expect(scrollThrough([10, 40, TOP_ZONE - 1, 20])).toEqual([true, true, true, true]);
  });

  it("hides after scrolling down past the threshold, then reveals on scrolling up past it", () => {
    const down = 400;
    expect(scrollThrough([down, down + SCROLL_THRESHOLD + 1], { visible: true, anchor: down })).toEqual([true, false]);
    const hidden = { visible: false, anchor: 1000 };
    expect(scrollThrough([1000 - SCROLL_THRESHOLD, 1000 - SCROLL_THRESHOLD - 1], hidden)).toEqual([false, true]);
  });

  it("ignores jitter smaller than the threshold", () => {
    expect(scrollThrough([500, 505, 498, 506, 500], { visible: true, anchor: 500 })).toEqual([true, true, true, true, true]);
  });

  it("measures from the turning point, so slow steady scrolling still hides", () => {
    // Many small steps down add up even though each is below the threshold.
    expect(scrollThrough([300, 305, 310, 315], { visible: true, anchor: 300 }).at(-1)).toBe(false);
  });

  it("measures reveal from the lowest point reached while hidden", () => {
    // Hidden at 800, keeps going down to 1500, then up a little: must count from 1500, not 800.
    const states = scrollThrough([1500, 1500 - SCROLL_THRESHOLD - 1], { visible: false, anchor: 800 });
    expect(states).toEqual([false, true]);
  });

  it("jumping to the top (e.g. Back to top) always reveals", () => {
    expect(scrollThrough([0], { visible: false, anchor: 3000 })).toEqual([true]);
  });
});
