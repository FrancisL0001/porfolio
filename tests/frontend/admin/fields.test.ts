import { describe, expect, it } from "vitest";
import { ApiError } from "../../../src/frontend/data/client";
import { EXPERIENCES, PROJECTS } from "../../../src/frontend/admin/content";
import { emptyValues, formErrors, parseItem, toBody, toValues } from "../../../src/frontend/admin/fields";
import { move } from "../../../src/frontend/admin/order";
import { experienceRow, projectRow } from "./fakeAdminApi";

describe("admin field spec", () => {
  it("round-trips an item through the form unchanged", () => {
    const row = projectRow(1, "Widget", {
      bullets: ["Fast", "Small"],
      tech: ["React", "Vite"],
      repo_url: "https://github.com/x/widget",
      image_url: "/projects/w.png",
      image_alt: "Widget",
      end: "2024-06",
    });
    const item = parseItem(PROJECTS.fields, row);
    const body = toBody(PROJECTS.fields, toValues(PROJECTS.fields, item));
    const expected = Object.fromEntries(PROJECTS.fields.map((f) => [f.name, row[f.name]]));
    expect(body).toEqual(expected);
  });

  it("sends blank optional text as null and trims everything", () => {
    const values = { ...emptyValues(EXPERIENCES.fields), organization: "  Acme ", role: "Dev", start: "2024-01", location: "   " };
    const body = toBody(EXPERIENCES.fields, values);
    expect(body).toMatchObject({ organization: "Acme", location: null, end: null, published: false });
  });

  it("keeps blank required text so the server can name the field", () => {
    expect(toBody(EXPERIENCES.fields, emptyValues(EXPERIENCES.fields)).organization).toBe("");
  });

  it("splits lines and tags, dropping empties", () => {
    const values = { ...emptyValues(PROJECTS.fields), bullets: " one \n\n two\r\n", tech: "React, , Vite ," };
    expect(toBody(PROJECTS.fields, values)).toMatchObject({ bullets: ["one", "two"], tech: ["React", "Vite"] });
  });

  it("starts new items as drafts", () => {
    expect(emptyValues(PROJECTS.fields).published).toBe(false);
  });

  it.each([
    ["missing id", { ...experienceRow(1, "A"), id: undefined }],
    ["published not boolean", experienceRow(1, "A", { published: "yes" })],
    ["bad month", experienceRow(1, "A", { start: "2024-13" })],
    ["bullets not a list", experienceRow(1, "A", { bullets: "x" })],
  ])("rejects a malformed item (%s)", (_, row) => {
    expect(() => parseItem(EXPERIENCES.fields, row)).toThrow();
  });

  it("spreads 422 details onto fields and the form", () => {
    const error = new ApiError(422, "x", {
      detail: [
        { loc: ["body", "start"], msg: "Value error, must be a month as YYYY-MM" },
        { loc: ["body", "bullets", 2], msg: "String should have at most 300 characters" },
        { loc: ["body"], msg: "Value error, an image needs alt text" },
      ],
    });
    expect(formErrors(error)).toEqual({
      fields: { start: "must be a month as YYYY-MM", bullets: "String should have at most 300 characters" },
      form: "an image needs alt text",
    });
  });

  it("shows a string detail above the form", () => {
    expect(formErrors(new ApiError(422, "x", { detail: "Nope." })).form).toBe("Nope.");
    expect(formErrors(new ApiError(422, "x", "garbage")).form).toMatch(/rejected/);
  });
});

describe("order helper", () => {
  it("moves an item and returns a new array", () => {
    const list = ["a", "b", "c"];
    expect(move(list, 0, 1)).toEqual(["b", "a", "c"]);
    expect(move(list, 2, -2)).toEqual(["c", "a", "b"]);
    expect(list).toEqual(["a", "b", "c"]);
  });

  it("refuses moves past either end", () => {
    expect(move(["a", "b"], 0, -1)).toBeNull();
    expect(move(["a", "b"], 1, 1)).toBeNull();
    expect(move([], 0, 1)).toBeNull();
  });
});
