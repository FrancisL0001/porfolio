import { describe, expect, it } from "vitest";
import { ApiError } from "../../../src/frontend/data/client";
import { fieldErrors } from "../../../src/frontend/data/contact";

const unprocessable = (detail: unknown) => new ApiError(422, "x", { detail });

describe("fieldErrors", () => {
  it("maps FastAPI 422 locations onto form fields with our own wording", () => {
    const errors = fieldErrors(
      unprocessable([
        { loc: ["body", "email"], msg: "Value error, must be a valid email address" },
        { loc: ["body", "message"], msg: "String should have at least 10 characters" },
      ]),
    );
    expect(Object.keys(errors).sort()).toEqual(["email", "message"]);
    expect(errors.email).not.toContain("Value error");
  });

  it("ignores locations that are not form fields", () => {
    expect(fieldErrors(unprocessable([{ loc: ["body", "admin"] }, { loc: ["body"] }]))).toEqual({});
  });

  it("returns nothing for other statuses or malformed bodies", () => {
    expect(fieldErrors(new ApiError(500, "x", { detail: [{ loc: ["body", "email"] }] }))).toEqual({});
    expect(fieldErrors(new ApiError(422, "x", "nope"))).toEqual({});
    expect(fieldErrors(new ApiError(422, "x", { detail: [{ loc: "email" }] }))).toEqual({});
  });
});
