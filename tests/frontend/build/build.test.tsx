import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { renderApp } from "../renderApp";
import { REDUCED_MOTION } from "../../../src/frontend/effects/useMediaQuery";
import { COARSE_POINTER } from "../../../src/frontend/build/BuildProvider";
import { setMediaQueries } from "../media";

const VIEWPORT = 800;

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "requestAnimationFrame", "cancelAnimationFrame", "performance"],
  });
  Object.defineProperty(window, "innerHeight", { value: VIEWPORT, configurable: true });
});

afterEach(() => {
  // Unmount and let already-scheduled frames run on the fake clock first: motion's shared
  // frame loop must not be left waiting for a fake frame that real timers will never fire.
  cleanup();
  act(() => void vi.advanceTimersByTime(100));
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const region = (name: string) => screen.getByRole("region", { name });
const rootOf = (name: string) => region(name).querySelector<HTMLElement>("[data-build-root]")!;
const stateOf = (name: string) => rootOf(name).dataset.buildState;
const cursorsIn = (name: string) => within(rootOf(name)).queryAllByText(/^(layout|copy|style|data)$/);

/** Place a section on screen: `top` and `height` in px, relative to the viewport. Then let the page react to a scroll. */
function placeSection(name: string, top: number, height = 600) {
  vi.spyOn(rootOf(name), "getBoundingClientRect").mockReturnValue({
    top,
    bottom: top + height,
    height,
    left: 0,
    right: 800,
    width: 800,
    x: 0,
    y: top,
    toJSON: () => ({}),
  } as DOMRect);
  act(() => {
    window.dispatchEvent(new Event("scroll"));
    vi.advanceTimersByTime(20); // one animation frame for the scroll check
  });
}

const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

/** Let time pass in small steps, each committed by React, with promises settling in between (as in a browser). */
async function settle(ms: number) {
  for (let elapsed = 0; elapsed < ms; elapsed += 50) {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(50);
    });
  }
}

describe("agentic build", () => {
  it("keeps every section's content in the DOM while it waits to be built", () => {
    renderApp("/");
    expect(stateOf("About")).toBe("pending");
    expect(stateOf("Skills")).toBe("pending");
    expect(within(region("About")).getByRole("heading", { name: "About" })).toBeTruthy();
    expect(within(region("Skills")).getByRole("tablist")).toBeTruthy();
  });

  it("builds an engaged section after a short dwell, then hands everything back", () => {
    renderApp("/");
    placeSection("About", 100);
    expect(stateOf("About")).toBe("pending"); // dwell not over yet

    wait(200);
    expect(stateOf("About")).toBe("building");
    expect(cursorsIn("About").length).toBeGreaterThan(0);

    wait(4000);
    expect(stateOf("About")).toBe("done");
    expect(cursorsIn("About")).toHaveLength(0);
    for (const block of rootOf("About").querySelectorAll<HTMLElement>("[data-build]")) {
      expect(block.style.opacity).toBe("");
      expect(block.style.clipPath).toBe("");
    }
  });

  it("does not build a section the visitor only scrolls past", () => {
    renderApp("/");
    placeSection("About", 100);
    wait(50);
    placeSection("About", -2000);
    wait(1000);
    expect(stateOf("About")).toBe("pending");
  });

  it("finishes instantly on a keypress", () => {
    renderApp("/");
    placeSection("About", 100);
    wait(200);
    expect(stateOf("About")).toBe("building");
    act(() => void fireEvent.keyDown(document.body, { key: "ArrowDown" }));
    expect(stateOf("About")).toBe("done");
  });

  it("finishes instantly on a pointer press", () => {
    renderApp("/");
    placeSection("About", 100);
    wait(200);
    act(() => void fireEvent.pointerDown(document.body));
    expect(stateOf("About")).toBe("done");
  });

  it("finishes the build when the section is scrolled away mid-build", () => {
    renderApp("/");
    placeSection("About", 100);
    wait(200);
    expect(stateOf("About")).toBe("building");
    placeSection("About", -580); // 20px left on screen
    expect(stateOf("About")).toBe("done");
  });

  it("finishes a section as soon as focus moves into it", () => {
    renderApp("/");
    act(() => within(region("Contact")).getByRole("textbox", { name: /name/i }).focus());
    expect(stateOf("Contact")).toBe("done");
  });

  it("builds once per visit: coming back shows it finished", () => {
    renderApp("/");
    placeSection("About", 100);
    wait(4000);
    placeSection("About", -3000);
    placeSection("About", 100);
    wait(300);
    expect(stateOf("About")).toBe("done");
    expect(cursorsIn("About")).toHaveLength(0);
  });

  it("on an anchor jump, finishes the sections passed and builds only the target", () => {
    renderApp("/");
    act(() => void fireEvent.click(screen.getByRole("link", { name: /see my work/i })));
    placeSection("About", 200); // flying past
    expect(stateOf("About")).toBe("done");

    placeSection("Projects", 50);
    wait(200);
    expect(stateOf("Projects")).toBe("building");
  });

  it("uses two cursors on phones", () => {
    setMediaQueries([COARSE_POINTER]);
    renderApp("/");
    placeSection("About", 100);
    wait(200);
    expect(cursorsIn("About")).toHaveLength(2);
  });

  it("keeps the cursors decorative", () => {
    renderApp("/");
    placeSection("About", 100);
    wait(200);
    const overlay = cursorsIn("About")[0]!.closest("[aria-hidden]")!;
    expect(overlay.className).toContain("pointer-events-none");
  });

  it("shows everything at once, with no cursors and no fades, under reduced motion", () => {
    setMediaQueries([REDUCED_MOTION]);
    renderApp("/");
    for (const root of document.querySelectorAll<HTMLElement>("[data-build-root]")) {
      expect(root.dataset.buildState).toBe("done");
    }
    placeSection("About", 100);
    wait(500);
    expect(cursorsIn("About")).toHaveLength(0);
    expect(region("About").style.opacity).toBe("");
  });
});

describe("agentic build with API data", () => {
  // API shape (snake_case), as the projects endpoint sends it.
  const PROJECTS = [1, 2].map((id) => ({
    id,
    title: `Project ${id}`,
    summary: "Summary",
    bullets: [],
    tech: [],
    repo_url: null,
    demo_url: null,
    image_url: null,
    image_alt: null,
    start: null,
    end: null,
  }));

  it("waits on the skeleton while loading, then builds the real content", async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (url.endsWith("/projects")) {
          await gate;
          return Response.json(PROJECTS);
        }
        throw new TypeError("network disabled in tests");
      }),
    );
    renderApp("/");
    placeSection("Projects", 50);
    await settle(4000);
    expect(stateOf("Projects")).toBe("building"); // cursors hover over the skeleton
    expect(cursorsIn("Projects").length).toBeGreaterThan(0);

    await act(async () => {
      release();
      await gate;
    });
    await settle(4000);
    expect(stateOf("Projects")).toBe("done");
    expect(within(region("Projects")).getByRole("button", { name: "Project 1" })).toBeTruthy();
  });

  it("ends the build and shows the error state when loading fails", async () => {
    renderApp("/"); // every request fails
    placeSection("Projects", 50);
    await settle(4000);
    expect(stateOf("Projects")).toBe("done");
    expect(within(region("Projects")).getByRole("alert").textContent).toMatch(/couldn't load projects/);
  });
});
