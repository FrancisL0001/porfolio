import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderApp } from "../renderApp";
import { SECTIONS } from "../../../src/frontend/app/sections";
import { REDUCED_MOTION } from "../../../src/frontend/effects/useMediaQuery";
import { setMediaQueries } from "../media";

afterEach(() => {
  vi.restoreAllMocks();
  setScrollY(0);
});

function setScrollY(y: number) {
  Object.defineProperty(window, "scrollY", { value: y, configurable: true });
}

const PAGE_HEIGHT = 10_000;

/** Lay sections out at the given viewport tops (jsdom has no layout), then scroll. */
async function scrollTo(y: number, tops: Partial<Record<string, number>> = {}) {
  Object.defineProperty(document.documentElement, "scrollHeight", { value: PAGE_HEIGHT, configurable: true });
  for (const { id } of SECTIONS) {
    const el = document.getElementById(id);
    if (el) vi.spyOn(el, "getBoundingClientRect").mockReturnValue({ top: tops[id] ?? 5000 } as DOMRect);
  }
  setScrollY(y);
  await act(async () => {
    window.dispatchEvent(new Event("scroll"));
    await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));
  });
}

const mainNav = () => screen.getByRole("navigation", { name: "Main" });
const header = () => mainNav().closest("header") as HTMLElement;
const currentLinks = () => within(mainNav()).queryAllByRole("link").filter((a) => a.getAttribute("aria-current"));

describe("active section", () => {
  it("marks the section being read, and none in the hero", async () => {
    renderApp("/");
    await scrollTo(0);
    expect(currentLinks()).toEqual([]);

    await scrollTo(1500, { about: -800, experience: 100 });
    expect(currentLinks().map((a) => a.textContent)).toEqual(["Experience"]);
    expect(currentLinks()[0]?.getAttribute("aria-current")).toBe("location");
  });

  it("marks the last section once scrolled to the bottom", async () => {
    renderApp("/");
    await scrollTo(PAGE_HEIGHT - window.innerHeight, { about: -3000, experience: -2000, projects: -1000, skills: 0, contact: 600 });
    expect(currentLinks().map((a) => a.textContent)).toEqual(["Contact"]);
  });
});

describe("hide on scroll", () => {
  it("hides while scrolling down and returns on scrolling up", async () => {
    renderApp("/");
    await scrollTo(100);
    await scrollTo(600);
    expect(header().dataset.hidden).toBe("true");
    await scrollTo(500);
    expect(header().dataset.hidden).toBeUndefined();
  });

  it("comes back when keyboard focus moves into it", async () => {
    renderApp("/");
    await scrollTo(100);
    await scrollTo(600);
    await userEvent.tab(); // skip link
    await userEvent.tab(); // first navbar link
    expect(header().contains(document.activeElement)).toBe(true);
    expect(header().dataset.hidden).toBeUndefined();
  });

  // Regression: a mouse click focuses the button in Chrome/Firefox; that focus used to pin the navbar.
  it.each([
    ["the theme toggle", () => screen.getByRole("button", { name: /switch to light theme/i })],
    ["a section link", () => within(mainNav()).getByRole("link", { name: "About" })],
  ])("still hides after %s is clicked with the mouse", async (_, target) => {
    renderApp("/");
    await userEvent.click(target());
    expect(header().contains(document.activeElement)).toBe(true);
    await scrollTo(100);
    await scrollTo(600);
    expect(header().dataset.hidden).toBe("true");
  });

  it("never hides with reduced motion", async () => {
    setMediaQueries([REDUCED_MOTION]);
    renderApp("/");
    await scrollTo(100);
    await scrollTo(900);
    expect(header().dataset.hidden).toBeUndefined();
  });
});

describe("mobile menu", () => {
  const menuButton = () => screen.getByRole("button", { name: "Menu" });
  const panel = () => screen.queryByRole("navigation", { name: "Sections" });

  it("opens a panel with every section and closes when one is chosen", async () => {
    renderApp("/");
    expect(menuButton().getAttribute("aria-expanded")).toBe("false");
    await userEvent.click(menuButton());
    expect(menuButton().getAttribute("aria-expanded")).toBe("true");
    expect(menuButton().getAttribute("aria-controls")).toBe(panel()?.id);
    const links = within(panel() as HTMLElement).getAllByRole("link");
    expect(links.map((a) => a.getAttribute("href"))).toEqual(SECTIONS.map(({ id }) => `/#${id}`));

    await userEvent.click(within(panel() as HTMLElement).getByRole("link", { name: /Projects/ }));
    await waitFor(() => expect(panel()).toBeNull());
  });

  it("closes on Escape and gives focus back to the button", async () => {
    renderApp("/");
    await userEvent.click(menuButton());
    act(() => within(panel() as HTMLElement).getAllByRole("link")[2]?.focus()); // focus inside the panel
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(panel()).toBeNull());
    expect(document.activeElement).toBe(menuButton());
  });

  it("closes on a click outside", async () => {
    renderApp("/");
    await userEvent.click(menuButton());
    fireEvent.pointerDown(document.body);
    await waitFor(() => expect(panel()).toBeNull());
  });

  it("closes when focus leaves the navbar", async () => {
    renderApp("/");
    await userEvent.click(menuButton());
    act(() => screen.getByRole("heading", { level: 1 }).closest("section")?.querySelector("a")?.focus());
    await waitFor(() => expect(panel()).toBeNull());
  });

  it("keeps the navbar shown while open", async () => {
    renderApp("/");
    await userEvent.click(menuButton());
    await scrollTo(100);
    await scrollTo(900);
    expect(header().dataset.hidden).toBeUndefined();
  });
});

describe("theme toggle", () => {
  it("still toggles with reduced motion", async () => {
    setMediaQueries([REDUCED_MOTION]);
    renderApp("/");
    await userEvent.click(screen.getByRole("button", { name: "Switch to light theme" }));
    expect(screen.getByRole("button", { name: "Switch to dark theme" })).toBeTruthy();
    expect(document.documentElement.dataset.theme).toBe("light");
  });
});

describe("footer", () => {
  const footer = () => screen.getByRole("contentinfo");

  it("signs off with the year, profiles, resume and a way back to the top", () => {
    renderApp("/");
    expect(footer().textContent).toContain(`© ${new Date().getFullYear()} Francois Sandy Leutou`);
    const nav = within(footer()).getByRole("navigation", { name: "Footer" });
    for (const name of [/GitHub/, /LinkedIn/]) {
      const link = within(nav).getByRole("link", { name });
      expect(link.getAttribute("target")).toBe("_blank");
      expect(link.getAttribute("rel")).toContain("noopener");
      expect(link.textContent).toMatch(/opens in a new tab/);
    }
    expect(within(nav).getByRole("link", { name: "Resume" }).hasAttribute("download")).toBe(true);
    const top = within(nav).getByRole("link", { name: /back to top/i });
    expect(document.getElementById(top.getAttribute("href")?.slice(1) ?? "")).not.toBeNull();
  });

  it("appears on other public pages but not in the admin", async () => {
    const { unmount } = renderApp("/nope");
    expect(screen.getByRole("contentinfo")).toBeTruthy();
    unmount();
    renderApp("/lfs");
    await screen.findByRole("alert"); // admin rendered (server unreachable in tests)
    expect(screen.queryByRole("contentinfo")).toBeNull();
  });
});
