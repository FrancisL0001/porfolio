import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderApp } from "../renderApp";
import { HOLD_MS } from "../../../src/frontend/admin/HoldToConfirm";
import { installFakeAdmin, json } from "./fakeAdminApi";

afterEach(() => vi.useRealTimers());

async function openDashboard(tab?: "Projects" | "Experiences" | "Education") {
  renderApp("/lfs");
  await screen.findByRole("button", { name: "Sign out" });
  if (tab) await userEvent.click(screen.getByRole("tab", { name: tab }));
}

/** Hold a delete button for the full duration, faking only setTimeout so the fetch still resolves. */
async function holdToDelete(name: string) {
  const button = screen.getByRole("button", { name: `Hold to delete ${name}` });
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  fireEvent.pointerDown(button, { button: 0 });
  await act(async () => void (await vi.advanceTimersByTimeAsync(HOLD_MS)));
  vi.useRealTimers();
}

const rowTitles = () =>
  within(screen.getByRole("tabpanel"))
    .getAllByRole("listitem")
    .map((li) => li.querySelector("p")?.textContent);

describe("dashboard tabs", () => {
  it("opens on messages, announces the unread count and supports arrow keys", async () => {
    installFakeAdmin();
    await openDashboard();
    const messagesTab = await screen.findByRole("tab", { name: "Messages (1 unread)" });
    expect(messagesTab.getAttribute("aria-selected")).toBe("true");

    messagesTab.focus();
    await userEvent.keyboard("{ArrowRight}");
    const projectsTab = screen.getByRole("tab", { name: "Projects" });
    expect(projectsTab.getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(projectsTab);
    expect(await screen.findByText("Widget")).toBeTruthy();
  });

  it("returns to the login form when the session has expired", async () => {
    const api = installFakeAdmin();
    api.override((_method, path) => (path === "/lfs/projects" ? json({ detail: "Not signed in." }, 401) : undefined));
    await openDashboard("Projects");
    expect(await screen.findByLabelText("Password")).toBeTruthy();
    expect(screen.getByRole("status").textContent).toMatch(/session expired/i);
  });
});

describe("messages", () => {
  it("lists newest first and marks an unread message read when opened", async () => {
    const api = installFakeAdmin();
    await openDashboard();
    const grace = await screen.findByRole("button", { name: /Grace/ });
    expect(screen.getAllByRole("button", { expanded: false }).map((b) => b.textContent)).toEqual([
      expect.stringContaining("Grace"),
      expect.stringContaining("Ada"),
    ]);
    expect(within(grace).getByText("New")).toBeTruthy();

    await userEvent.click(grace);
    expect(grace.getAttribute("aria-expanded")).toBe("true");
    expect(api.callsTo("PATCH", "/lfs/messages/2")[0]?.body).toEqual({ read: true });
    expect(within(grace).queryByText("New")).toBeNull();
    expect(screen.getByRole("tab", { name: "Messages" })).toBeTruthy(); // no unread left
    expect(screen.getByRole("link", { name: /reply to grace@example.com/i }).getAttribute("href")).toBe(
      "mailto:grace%40example.com",
    );

    await userEvent.click(screen.getByRole("button", { name: "Mark unread" }));
    expect(api.callsTo("PATCH", "/lfs/messages/2")[1]?.body).toEqual({ read: false });
    expect(screen.getByRole("tab", { name: "Messages (1 unread)" })).toBeTruthy();
  });

  it("reverts the read state when the update fails", async () => {
    const api = installFakeAdmin();
    api.override((method) => (method === "PATCH" ? json({ detail: "boom" }, 500) : undefined));
    await openDashboard();
    await userEvent.click(await screen.findByRole("button", { name: /Grace/ }));
    expect((await screen.findByRole("alert")).textContent).toMatch(/couldn't update/i);
    expect(screen.getByRole("tab", { name: "Messages (1 unread)" })).toBeTruthy();
  });

  it("deletes a message after a full hold", async () => {
    const api = installFakeAdmin();
    await openDashboard();
    await userEvent.click(await screen.findByRole("button", { name: /Ada/ }));
    await holdToDelete("message from Ada");
    await waitFor(() => expect(screen.queryByRole("button", { name: /Ada/ })).toBeNull());
    expect(api.callsTo("DELETE", "/lfs/messages/1")).toHaveLength(1);
  });
});

describe("projects", () => {
  it("lists drafts with a badge", async () => {
    installFakeAdmin();
    await openDashboard("Projects");
    await screen.findByText("Gadget");
    expect(rowTitles()).toEqual(["Widget", "Gadget"]);
    const gadget = screen.getByText("Gadget").closest("li") as HTMLElement;
    expect(within(gadget).getByText("Draft")).toBeTruthy();
    expect(within(screen.getByText("Widget").closest("li") as HTMLElement).queryByText("Draft")).toBeNull();
  });

  it("creates a project from the editor and refreshes the list", async () => {
    const api = installFakeAdmin();
    await openDashboard("Projects");
    await userEvent.click(await screen.findByRole("button", { name: "New project" }));
    const dialog = screen.getByRole("dialog", { name: "New project" });
    const field = (label: string) => within(dialog).getByLabelText(new RegExp(`^${label}`));

    await userEvent.type(field("Title"), "Sprocket");
    await userEvent.type(field("Summary"), "Spins things.");
    await userEvent.type(field("Bullets"), "Fast{Enter}{Enter}Small");
    await userEvent.type(field("Tech"), "React, Vite");
    await userEvent.type(field("Start"), "2025-02");
    await userEvent.click(field("Published"));
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(api.callsTo("POST", "/lfs/projects")[0]?.body).toEqual({
      title: "Sprocket",
      summary: "Spins things.",
      bullets: ["Fast", "Small"],
      tech: ["React", "Vite"],
      repo_url: null,
      demo_url: null,
      image_url: null,
      image_alt: null,
      start: "2025-02",
      end: null,
      published: true,
    });
    expect(await screen.findByText("Sprocket")).toBeTruthy();
  });

  it("edits a project with the form pre-filled", async () => {
    const api = installFakeAdmin();
    await openDashboard("Projects");
    await userEvent.click(await screen.findByRole("button", { name: "Edit Widget" }));
    const dialog = screen.getByRole("dialog", { name: "Edit Widget" });
    const title = within(dialog).getByLabelText(/^Title/) as HTMLInputElement;
    expect(title.value).toBe("Widget");
    expect((within(dialog).getByLabelText(/^Published/) as HTMLInputElement).checked).toBe(true);

    await userEvent.clear(title);
    await userEvent.type(title, "Widget 2");
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(api.callsTo("PUT", "/lfs/projects/1")[0]?.body).toMatchObject({ title: "Widget 2", published: true });
    expect(await screen.findByText("Widget 2")).toBeTruthy();
  });

  it("shows server validation errors next to the fields and keeps the input", async () => {
    const api = installFakeAdmin();
    api.override((method, path) =>
      method === "POST" && path === "/lfs/projects"
        ? json(
            {
              detail: [
                { loc: ["body", "repo_url"], msg: "Value error, must be an absolute http(s) URL" },
                { loc: ["body"], msg: "Value error, an image needs alt text" },
              ],
            },
            422,
          )
        : undefined,
    );
    await openDashboard("Projects");
    await userEvent.click(await screen.findByRole("button", { name: "New project" }));
    const dialog = screen.getByRole("dialog");
    await userEvent.type(within(dialog).getByLabelText(/^Title/), "Sprocket");
    await userEvent.type(within(dialog).getByLabelText(/^Summary/), "Spins things.");
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));

    const repo = within(dialog).getByLabelText(/^Repository URL/);
    await waitFor(() => expect(repo.getAttribute("aria-invalid")).toBe("true"));
    expect(repo.getAttribute("aria-describedby")).toContain("project-repo_url-error");
    expect(within(dialog).getByText("must be an absolute http(s) URL")).toBeTruthy();
    expect(within(dialog).getByRole("alert").textContent).toBe("an image needs alt text");
    expect((within(dialog).getByLabelText(/^Title/) as HTMLInputElement).value).toBe("Sprocket");
  });

  it("closes the editor without saving on Cancel or Escape", async () => {
    const api = installFakeAdmin();
    await openDashboard("Projects");
    await userEvent.click(await screen.findByRole("button", { name: "New project" }));
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "Edit Widget" }));
    fireEvent(screen.getByRole("dialog"), new Event("cancel", { cancelable: true })); // what Escape dispatches
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(api.calls.filter((c) => c.method === "POST" || c.method === "PUT")).toEqual([]);
  });

  it("reorders with the arrow keys and saves the new order in one request", async () => {
    const api = installFakeAdmin();
    await openDashboard("Projects");
    const handle = await screen.findByRole("button", { name: "Reorder Widget" });
    handle.focus();
    await userEvent.keyboard("{ArrowDown}");
    expect(rowTitles()).toEqual(["Gadget", "Widget"]);
    expect(api.callsTo("PUT", "/lfs/projects/order").map((c) => c.body)).toEqual([{ ids: [2, 1] }]);

    await userEvent.keyboard("{ArrowDown}"); // already last: nothing to save
    expect(api.callsTo("PUT", "/lfs/projects/order")).toHaveLength(1);
  });

  it("puts the order back when saving it fails", async () => {
    const api = installFakeAdmin();
    api.override((_method, path) => (path === "/lfs/projects/order" ? json({ detail: "boom" }, 500) : undefined));
    await openDashboard("Projects");
    (await screen.findByRole("button", { name: "Reorder Widget" })).focus();
    await userEvent.keyboard("{ArrowDown}");
    expect((await screen.findByRole("alert")).textContent).toMatch(/put back/i);
    expect(rowTitles()).toEqual(["Widget", "Gadget"]);
  });

  it("deletes a project after a full hold", async () => {
    const api = installFakeAdmin();
    await openDashboard("Projects");
    await screen.findByText("Widget");
    await holdToDelete("Widget");
    await waitFor(() => expect(screen.queryByText("Widget")).toBeNull());
    expect(api.callsTo("DELETE", "/lfs/projects/1")).toHaveLength(1);
  });

  it("offers a working retry when the list fails to load", async () => {
    const api = installFakeAdmin();
    let down = true;
    api.override((_method, path) => (down && path === "/lfs/projects" ? json({ detail: "boom" }, 500) : undefined));
    await openDashboard("Projects");
    expect((await screen.findByRole("alert")).textContent).toMatch(/couldn't load/i);
    down = false;
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("Widget")).toBeTruthy();
  });
});

describe("experiences", () => {
  it("creates an experience, with no reorder handles", async () => {
    const api = installFakeAdmin();
    await openDashboard("Experiences");
    await screen.findByText("Acme");
    expect(screen.queryByRole("button", { name: /^Reorder/ })).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "New experience" }));
    const dialog = screen.getByRole("dialog", { name: "New experience" });
    await userEvent.type(within(dialog).getByLabelText(/^Organization/), "Globex");
    await userEvent.type(within(dialog).getByLabelText(/^Role/), "Intern");
    await userEvent.type(within(dialog).getByLabelText(/^Start/), "2025-06");
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(api.callsTo("POST", "/lfs/experiences")[0]?.body).toEqual({
      organization: "Globex",
      role: "Intern",
      location: null,
      start: "2025-06",
      end: null,
      bullets: [],
      tech: [],
      published: false,
    });
    expect(await screen.findByText("Globex")).toBeTruthy();
  });
});

describe("education", () => {
  it("creates an education item with courses one per line, with no reorder handles", async () => {
    const api = installFakeAdmin();
    await openDashboard("Education");
    await screen.findByText("Brown University");
    expect(screen.queryByRole("button", { name: /^Reorder/ })).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "New education item" }));
    const dialog = screen.getByRole("dialog", { name: "New education item" });
    await userEvent.type(within(dialog).getByLabelText(/^Institution/), "CodePath");
    await userEvent.type(within(dialog).getByLabelText(/^Program/), "Advanced Software Engineering");
    await userEvent.type(within(dialog).getByLabelText(/^Start/), "2025-06");
    await userEvent.type(within(dialog).getByLabelText(/^Relevant courses/), "Systems design{Enter}  {Enter}Testing ");
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(api.callsTo("POST", "/lfs/education")[0]?.body).toEqual({
      institution: "CodePath",
      program: "Advanced Software Engineering",
      location: null,
      start: "2025-06",
      end: null,
      courses: ["Systems design", "Testing"],
      notes: [],
      published: false,
    });
    expect(await screen.findByText("CodePath")).toBeTruthy();
  });
});
