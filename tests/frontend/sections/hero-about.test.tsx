import { describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import { renderApp } from "../renderApp";
import { profile } from "../../../src/frontend/content/profile";
import { REDUCED_MOTION } from "../../../src/frontend/effects/useMediaQuery";
import { setMediaQueries } from "../media";

describe("hero", () => {
  it("shows the name as the page's only h1", () => {
    renderApp("/");
    const h1s = screen.getAllByRole("heading", { level: 1 });
    expect(h1s).toHaveLength(1);
    expect(h1s[0]!.textContent).toBe(profile.name);
  });

  it("renders the summary and focus tags as text", () => {
    renderApp("/");
    expect(screen.getByText(profile.summary)).toBeTruthy();
    const tags = within(screen.getByRole("list", { name: "Focus areas" })).getAllByRole("listitem");
    expect(tags.map((t) => t.textContent)).toEqual([...profile.tags]);
  });

  it("links its calls to action to projects and contact", () => {
    renderApp("/");
    expect(screen.getByRole("link", { name: /see my work/i }).getAttribute("href")).toBe("#projects");
    expect(screen.getByRole("link", { name: /get in touch/i }).getAttribute("href")).toBe("#contact");
  });

  it("links to GitHub and LinkedIn in a new tab, safely", () => {
    renderApp("/");
    const list = screen.getByRole("list", { name: "Elsewhere" });
    const links = within(list).getAllByRole("link");
    expect(links.map((a) => a.getAttribute("href"))).toEqual(profile.links.map((l) => l.href));
    for (const link of links) {
      expect(link.getAttribute("target")).toBe("_blank");
      expect(link.getAttribute("rel")).toContain("noopener");
      expect(link.getAttribute("aria-label")).toMatch(/opens in a new tab/);
    }
  });

  it("starts fully visible with reduced motion", () => {
    setMediaQueries([REDUCED_MOTION]);
    renderApp("/");
    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1.style.opacity).not.toBe("0");
    expect(h1.closest("[style*='opacity: 0']")).toBeNull();
  });
});

describe("about", () => {
  it("renders the bio, facts and hobbies inside the about section", () => {
    renderApp("/");
    const about = screen.getByRole("region", { name: "About" });
    for (const paragraph of profile.about) expect(within(about).getByText(paragraph)).toBeTruthy();
    for (const { value } of profile.facts) expect(within(about).getByText(value)).toBeTruthy();
    for (const { label } of profile.hobbies) expect(within(about).getByText(label)).toBeTruthy();
  });

  it("gives the portrait alt text and fixed dimensions", () => {
    renderApp("/");
    const img = screen.getByRole("img", { name: profile.portrait.alt });
    expect(img.getAttribute("width")).toBeTruthy();
    expect(img.getAttribute("height")).toBeTruthy();
  });
});
