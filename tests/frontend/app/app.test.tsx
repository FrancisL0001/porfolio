import { describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderApp } from "../renderApp";
import { SECTIONS } from "../../../src/frontend/app/sections";

describe("public layout", () => {
  it("renders the navbar with a link to every section", () => {
    renderApp("/");
    const nav = screen.getByRole("navigation", { name: "Main" });
    for (const { id, label } of SECTIONS) {
      expect(within(nav).getByRole("link", { name: label })).toHaveProperty("hash", `#${id}`);
    }
  });

  it("renders a landmark section for every navbar entry", () => {
    renderApp("/");
    for (const { label } of SECTIONS) {
      expect(screen.getByRole("heading", { level: 2, name: label })).toBeTruthy();
    }
  });

  it("offers the resume as a download", () => {
    renderApp("/");
    const link = screen.getByRole("link", { name: /resume/i });
    expect(link.getAttribute("href")).toBe("/resume.pdf");
    expect(link.hasAttribute("download")).toBe(true);
  });

  it("never links to the admin panel", () => {
    renderApp("/");
    const hrefs = screen.getAllByRole("link").map((a) => a.getAttribute("href") ?? "");
    expect(hrefs.some((h) => h.includes("lfs"))).toBe(false);
  });

  it("shows a not-found page for unknown routes instead of crashing", () => {
    renderApp("/does-not-exist");
    expect(screen.getByRole("heading", { name: /page not found/i })).toBeTruthy();
    expect(screen.getByRole("navigation", { name: "Main" })).toBeTruthy();
  });
});

describe("theme toggle", () => {
  it("starts dark and switches to light, persisting the choice", async () => {
    renderApp("/");
    const toggle = screen.getByRole("button", { name: /switch to light theme/i });
    await userEvent.click(toggle);
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(localStorage.getItem("theme")).toBe("light");
    expect(screen.getByRole("button", { name: /switch to dark theme/i })).toBeTruthy();
  });
});

describe("admin route", () => {
  it("renders outside the public layout", () => {
    renderApp("/lfs");
    expect(screen.getByRole("heading", { name: "Admin" })).toBeTruthy();
    expect(screen.queryByRole("navigation", { name: "Main" })).toBeNull();
  });
});
