import { afterEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderApp } from "../../renderApp";
import { REDUCED_MOTION } from "../../../../src/frontend/effects/useMediaQuery";
import { setMediaQueries } from "../../media";

const EXPERIENCES = [
  { id: 1, organization: "Old Co", role: "Intern", location: "Remote", start: "2025-06", end: "2025-08", bullets: ["Built X"], tech: ["Python"] },
  { id: 2, organization: "Brown CS", role: "Teaching Assistant", location: null, start: "2026-12", end: null, bullets: [], tech: [] },
];

/** Stub the experiences endpoint; other sections' requests fail (their API-down path). Returns the experiences calls. */
function stubExperiences(...responses: Array<() => Promise<Response>>) {
  const spy = vi.fn(async () => {
    const next = responses.length > 1 ? responses.shift()! : responses[0]!;
    return next();
  });
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (url.endsWith("/experiences")) return spy();
      throw new TypeError(`network disabled in tests: ${url}`);
    }),
  );
  return spy;
}

const ok = (data: unknown) => async () => Response.json(data);
const fail = (status: number) => async () => new Response("", { status });

afterEach(() => vi.unstubAllGlobals());

function experienceRegion() {
  return screen.getByRole("region", { name: "Experience" });
}

describe("experience section", () => {
  it("shows a loading state, then every entry oldest first", async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    stubExperiences(async () => {
      await gate;
      return Response.json(EXPERIENCES);
    });
    renderApp("/");

    expect(within(experienceRegion()).getByText(/loading experience/i)).toBeTruthy();
    release();

    const list = await within(experienceRegion()).findByRole("list", { name: "Experience timeline" });
    const roles = within(list).getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
    expect(roles).toEqual(["Intern", "Teaching Assistant"]);
    expect(experienceRegion().querySelector("[aria-busy='true']")).toBeNull();
  });

  it("formats dates and marks ongoing roles as Present", async () => {
    stubExperiences(ok(EXPERIENCES));
    renderApp("/");
    const list = await within(experienceRegion()).findByRole("list", { name: "Experience timeline" });
    expect(within(list).getByText(/Jun 2025 – Aug 2025/)).toBeTruthy();
    expect(within(list).getByText(/Dec 2026 – Present/)).toBeTruthy();
  });

  it("shows an error with a retry that recovers", async () => {
    const spy = stubExperiences(fail(500), ok(EXPERIENCES));
    renderApp("/");

    const alert = await within(experienceRegion()).findByRole("alert");
    await userEvent.click(within(alert).getByRole("button", { name: /try again/i }));

    expect(await within(experienceRegion()).findByRole("list", { name: "Experience timeline" })).toBeTruthy();
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it("treats a malformed payload as an error, not a crash", async () => {
    stubExperiences(ok([{ id: "nope" }]));
    renderApp("/");
    expect(await within(experienceRegion()).findByRole("alert")).toBeTruthy();
  });

  it("shows an empty state when there are no entries", async () => {
    stubExperiences(ok([]));
    renderApp("/");
    expect(await within(experienceRegion()).findByText(/nothing on the timeline yet/i)).toBeTruthy();
  });

  it("renders a flat timeline with no 3D transforms under reduced motion", async () => {
    setMediaQueries([REDUCED_MOTION]);
    stubExperiences(ok(EXPERIENCES));
    renderApp("/");

    const list = await within(experienceRegion()).findByRole("list", { name: "Experience timeline" });
    const items = within(list).getAllByRole("listitem").filter((li) => li.parentElement === list);
    expect(items).toHaveLength(EXPERIENCES.length);
    for (const item of items) {
      expect(item.style.transform).toBe("");
      expect(item.style.opacity).toBe("");
    }
  });

  it("keeps every entry in the DOM in the flythrough too", async () => {
    stubExperiences(ok(EXPERIENCES));
    renderApp("/");
    const list = await within(experienceRegion()).findByRole("list", { name: "Experience timeline" });
    await waitFor(() =>
      expect(within(list).getAllByRole("listitem").filter((li) => li.parentElement === list)).toHaveLength(2),
    );
  });
});
