import { afterEach, describe, expect, it, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderApp } from "../renderApp";

// Far-future and past years keep the "Expected" checks independent of today's date.
const EDUCATION = [
  {
    id: 2,
    institution: "Brown University",
    program: "Sc.M. Computer Science",
    location: "Providence, RI",
    start: "2027-09",
    end: "2099-05",
    notes: ["Thesis on agents"],
    courses: ["CSCI 2950 Distributed Systems", "CSCI 2470 Deep Learning"],
  },
  {
    id: 1,
    institution: "CodePath",
    program: "Technical Interview Prep",
    location: null,
    start: "2020-01",
    end: "2020-04",
    notes: [],
    courses: [],
  },
];

/** Stub the education endpoint; other sections' requests fail (their API-down path). */
function stubEducation(...responses: Array<() => Promise<Response>>) {
  const spy = vi.fn(async () => (responses.length > 1 ? responses.shift()! : responses[0]!)());
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (url.endsWith("/education")) return spy();
      throw new TypeError(`network disabled in tests: ${url}`);
    }),
  );
  return spy;
}

const ok = (data: unknown) => async () => Response.json(data);
const fail = (status: number) => async () => new Response("", { status });

afterEach(() => vi.unstubAllGlobals());

const region = () => screen.getByRole("region", { name: "Education" });

async function cards() {
  const list = await within(region()).findByRole("list", { name: "Education history" });
  return within(list).getAllByRole("article");
}

describe("education section", () => {
  it("sits between About and Experience", () => {
    stubEducation(ok([]));
    renderApp("/");
    const ids = [...document.querySelectorAll("section[id]")].map((s) => s.id);
    expect(ids.indexOf("education")).toBe(ids.indexOf("about") + 1);
    expect(ids.indexOf("experience")).toBe(ids.indexOf("education") + 1);
  });

  it("renders every item in API order (newest first) with its details", async () => {
    stubEducation(ok(EDUCATION));
    renderApp("/");

    const [masters, codepath] = await cards();
    expect(within(masters!).getByRole("heading", { level: 3 }).textContent).toBe("Brown University");
    expect(within(masters!).getByText("Sc.M. Computer Science")).toBeTruthy();
    expect(within(masters!).getByText(/Providence, RI/)).toBeTruthy();
    expect(within(masters!).getByText("Thesis on agents")).toBeTruthy();
    expect(within(masters!).getByText("CSCI 2470 Deep Learning")).toBeTruthy();
    expect(within(codepath!).getByRole("heading", { level: 3 }).textContent).toBe("CodePath");
  });

  it("labels a future end as expected and a past one as a plain range", async () => {
    stubEducation(ok(EDUCATION));
    renderApp("/");

    const [masters, codepath] = await cards();
    expect(within(masters!).getByText(/Sep 2027 – Expected May 2099/)).toBeTruthy();
    expect(within(codepath!).getByText("Jan 2020 – Apr 2020")).toBeTruthy();
  });

  it("omits coursework and notes when an item has none", async () => {
    stubEducation(ok(EDUCATION));
    renderApp("/");

    const [masters, codepath] = await cards();
    expect(within(masters!).getByRole("heading", { name: /relevant coursework/i })).toBeTruthy();
    expect(within(codepath!).queryByRole("heading", { name: /relevant coursework/i })).toBeNull();
    expect(within(codepath!).queryByRole("list")).toBeNull();
  });

  it("shows an error with a retry that recovers", async () => {
    const spy = stubEducation(fail(500), ok(EDUCATION));
    renderApp("/");

    const alert = await within(region()).findByRole("alert");
    await userEvent.click(within(alert).getByRole("button", { name: /try again/i }));

    expect(await cards()).toHaveLength(2);
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it("shows an empty state when nothing is listed", async () => {
    stubEducation(ok([]));
    renderApp("/");
    expect(await within(region()).findByText(/no education listed yet/i)).toBeTruthy();
  });

  it("marks each card's parts as build blocks", async () => {
    stubEducation(ok(EDUCATION));
    renderApp("/");
    const [masters] = await cards();
    expect(masters!.querySelectorAll("[data-build]").length).toBe(5); // dates, institution, program, notes, courses
  });
});
