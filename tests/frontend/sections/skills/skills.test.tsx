import { describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderApp } from "../../renderApp";
import { SKILL_GROUPS } from "../../../../src/frontend/content/skills";

const region = () => screen.getByRole("region", { name: "Skills" });
const tabs = () => within(region()).getAllByRole("tab");
const panel = () => within(region()).getByRole("tabpanel");

describe("skills section", () => {
  it("renders one tab per category, wired to the panel", () => {
    renderApp("/");
    expect(tabs().map((t) => t.textContent)).toEqual(SKILL_GROUPS.map((g) => g.label));
    const selected = tabs().find((t) => t.getAttribute("aria-selected") === "true")!;
    expect(selected.getAttribute("aria-controls")).toBe(panel().id);
    expect(panel().getAttribute("aria-labelledby")).toBe(selected.id);
  });

  it("keeps only the selected tab in the tab order", () => {
    renderApp("/");
    expect(tabs().filter((t) => t.tabIndex === 0)).toHaveLength(1);
  });

  it("shows each category's skills when its tab is clicked", async () => {
    renderApp("/");
    for (const group of SKILL_GROUPS) {
      await userEvent.click(within(region()).getByRole("tab", { name: group.label }));
      const items = within(panel()).getAllByRole("listitem").map((li) => li.textContent);
      expect(items).toEqual([...group.skills]);
    }
  });

  it("moves selection and focus with arrow keys, Home and End", async () => {
    renderApp("/");
    tabs()[0]!.focus();

    await userEvent.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(tabs()[1]);
    expect(tabs()[1]!.getAttribute("aria-selected")).toBe("true");

    await userEvent.keyboard("{End}");
    expect(document.activeElement).toBe(tabs().at(-1));

    await userEvent.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(tabs()[0]);

    await userEvent.keyboard("{ArrowLeft}{Home}");
    expect(tabs()[0]!.getAttribute("aria-selected")).toBe("true");
  });
});
