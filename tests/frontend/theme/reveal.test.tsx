import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderApp } from "../renderApp";
import { REDUCED_MOTION } from "../../../src/frontend/effects/useMediaQuery";
import { setMediaQueries } from "../media";

let themeSeenInsideUpdate: string | undefined;
let labelSeenInsideUpdate: string | null | undefined;
let animate: ReturnType<typeof vi.fn>;
let startViewTransition: ReturnType<typeof vi.fn>;

beforeEach(() => {
  themeSeenInsideUpdate = undefined;
  // jsdom has neither View Transitions nor the Web Animations API: stand in for both.
  startViewTransition = vi.fn((update: () => void) => {
    update();
    themeSeenInsideUpdate = document.documentElement.dataset.theme;
    labelSeenInsideUpdate = document.querySelector("[aria-label^='Switch to']")?.getAttribute("aria-label");
    return { ready: Promise.resolve(), finished: Promise.resolve() };
  });
  animate = vi.fn();
  Object.defineProperty(document, "startViewTransition", { value: startViewTransition, configurable: true });
  Object.defineProperty(document.documentElement, "animate", { value: animate, configurable: true });
});

afterEach(() => {
  // Remove the stubs so other tests see jsdom's (absent) APIs.
  Reflect.deleteProperty(document, "startViewTransition");
  Reflect.deleteProperty(document.documentElement, "animate");
  vi.restoreAllMocks();
});

const toggle = () => screen.getByRole("button", { name: /switch to (light|dark) theme/i });

describe("theme reveal", () => {
  it("switches inside a view transition and spills the new theme from the toggle", async () => {
    renderApp("/");
    vi.spyOn(toggle(), "getBoundingClientRect").mockReturnValue({ left: 1000, top: 20, width: 44, height: 44 } as DOMRect);
    await userEvent.click(toggle());

    expect(startViewTransition).toHaveBeenCalledTimes(1);
    // The snapshot is taken right after the update: theme and React's re-render must both be done.
    expect(themeSeenInsideUpdate).toBe("light");
    expect(labelSeenInsideUpdate).toBe("Switch to dark theme");
    await waitFor(() => expect(animate).toHaveBeenCalledTimes(1));

    const [keyframes, options] = animate.mock.calls[0] as [{ clipPath: string[] }, KeyframeAnimationOptions];
    expect(options.pseudoElement).toBe("::view-transition-new(root)");
    expect(keyframes.clipPath.length).toBeGreaterThan(10);
    expect(keyframes.clipPath[0]).toMatch(/^path\("M1022 42 /); // starts at the button's centre
    expect(document.documentElement.classList.contains("theme-switching")).toBe(false); // cleaned up
  });

  it("morphs the icon and keeps the accessible name in step", async () => {
    renderApp("/");
    const icon = () => toggle().querySelector("svg");
    expect(icon()?.dataset.icon).toBe("sun");
    await userEvent.click(toggle());
    expect(icon()?.dataset.icon).toBe("moon");
    expect(toggle().getAttribute("aria-label")).toBe("Switch to dark theme");
    expect(localStorage.getItem("theme")).toBe("light");
  });

  it("switches instantly, without a transition, under reduced motion", async () => {
    setMediaQueries([REDUCED_MOTION]);
    renderApp("/");
    await userEvent.click(toggle());
    expect(startViewTransition).not.toHaveBeenCalled();
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("switches instantly in browsers without View Transitions", async () => {
    Reflect.deleteProperty(document, "startViewTransition");
    renderApp("/");
    await userEvent.click(toggle());
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(animate).not.toHaveBeenCalled();
  });
});
