import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderApp } from "../../renderApp";
import { REDUCED_MOTION } from "../../../../src/frontend/effects/useMediaQuery";
import { setMediaQueries } from "../../media";

const project = (id: number, title: string, extra: Record<string, unknown> = {}) => ({
  id,
  title,
  summary: `${title} summary`,
  bullets: [`${title} bullet`],
  tech: ["Python"],
  repo_url: null,
  demo_url: null,
  image_url: null,
  image_alt: null,
  start: null,
  end: null,
  ...extra,
});

const FOUR = [
  project(1, "Alpha", { repo_url: "https://example.com/alpha", image_url: "/projects/a.png", image_alt: "Alpha screenshot" }),
  project(2, "Beta"),
  project(3, "Gamma"),
  project(4, "Delta"),
];

function stubApi(projects: unknown) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (url.endsWith("/projects")) return Response.json(projects);
      if (url.endsWith("/experiences")) return Response.json([]);
      throw new Error(`unexpected fetch: ${url}`);
    }),
  );
}

afterEach(() => vi.unstubAllGlobals());

const region = () => screen.getByRole("region", { name: "Projects" });
const projectList = () => within(region()).findByRole("list", { name: "Project list" });
const cardButton = (title: string) => within(region()).getByRole("button", { name: title });
const status = () => within(region()).getByText(/^Project/, { selector: "[aria-live] *, [aria-live]" }).closest("[aria-live]")!;

describe("projects section", () => {
  it("renders projects in API order inside one list", async () => {
    stubApi(FOUR);
    renderApp("/");
    const list = await projectList();
    expect(within(list).getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual([
      "Alpha", "Beta", "Gamma", "Delta",
    ]);
  });

  it("uses the cylinder for 3+ projects and a grid for fewer", async () => {
    stubApi(FOUR);
    const { unmount } = renderApp("/");
    await projectList();
    expect(within(region()).getByRole("group", { name: "Projects" })).toBeTruthy();
    unmount();

    stubApi(FOUR.slice(0, 2));
    renderApp("/");
    await projectList();
    expect(within(region()).queryByRole("group", { name: "Projects" })).toBeNull();
  });

  it("uses the grid under reduced motion", async () => {
    setMediaQueries([REDUCED_MOTION]);
    stubApi(FOUR);
    renderApp("/");
    await projectList();
    expect(within(region()).queryByRole("group", { name: "Projects" })).toBeNull();
  });

  it("puts only the front card in the tab order", async () => {
    stubApi(FOUR);
    renderApp("/");
    await projectList();
    const tabbable = ["Alpha", "Beta", "Gamma", "Delta"].filter((t) => cardButton(t).tabIndex === 0);
    expect(tabbable).toEqual(["Alpha"]);
  });

  it("rotates with next/previous, wraps around, and announces the front project", async () => {
    stubApi(FOUR);
    renderApp("/");
    await projectList();

    await userEvent.click(within(region()).getByRole("button", { name: "Next project" }));
    expect(status().textContent).toMatch(/Project 02.*of.*04: Beta/);
    expect(cardButton("Beta").tabIndex).toBe(0);

    await userEvent.click(within(region()).getByRole("button", { name: "Previous project" }));
    await userEvent.click(within(region()).getByRole("button", { name: "Previous project" }));
    expect(status().textContent).toMatch(/: Delta/);
  });

  it("rotates with arrow keys and moves focus to the new front card", async () => {
    stubApi(FOUR);
    renderApp("/");
    await projectList();

    cardButton("Alpha").focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(cardButton("Beta"));
    await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(document.activeElement).toBe(cardButton("Delta"));
  });

  it("brings a side card to the front instead of opening it", async () => {
    stubApi(FOUR);
    renderApp("/");
    await projectList();

    await userEvent.click(cardButton("Gamma"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(status().textContent).toMatch(/: Gamma/);
  });

  it("does not treat a drag as a click", async () => {
    stubApi(FOUR);
    renderApp("/");
    await projectList();

    const button = cardButton("Alpha");
    const stage = within(region()).getByRole("list", { name: "Project list" }).parentElement!;
    act(() => {
      fireEvent.pointerDown(stage, { button: 0, clientX: 300, pointerId: 1 });
      fireEvent.pointerMove(stage, { clientX: 200, pointerId: 1 });
      fireEvent.pointerUp(stage, { clientX: 200, pointerId: 1 });
    });
    fireEvent.click(button);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("opens the front card in a dialog with details and links, and closes back to the card", async () => {
    stubApi(FOUR);
    renderApp("/");
    await projectList();

    await userEvent.click(cardButton("Alpha"));
    const dialog = screen.getByRole("dialog", { name: "Alpha" });
    expect(within(dialog).getByText("Alpha bullet")).toBeTruthy();
    const source = within(dialog).getByRole("link", { name: /source/i });
    expect(source.getAttribute("href")).toBe("https://example.com/alpha");
    expect(source.getAttribute("rel")).toContain("noopener");

    await userEvent.click(within(dialog).getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(cardButton("Alpha"));
  });

  it("closes the dialog on Escape (the browser's cancel event)", async () => {
    stubApi(FOUR);
    renderApp("/");
    await projectList();

    await userEvent.click(cardButton("Alpha"));
    act(() => {
      screen.getByRole("dialog").dispatchEvent(new Event("cancel", { cancelable: true }));
    });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("shows screenshots with their alt text, and a decorative visual otherwise", async () => {
    stubApi(FOUR);
    renderApp("/");
    const list = await projectList();
    expect(within(list).getByRole("img", { name: "Alpha screenshot" })).toBeTruthy();
    expect(within(list).getAllByRole("img")).toHaveLength(1);
  });

  it("shows an error with retry when the API fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 503 })));
    renderApp("/");
    const alert = await within(region()).findByRole("alert");
    expect(alert.textContent).toMatch(/couldn't load projects/);
  });
});
