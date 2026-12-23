import { describe, expect, it } from "vitest";
import { parseEducation } from "../../../src/frontend/data/education";

const valid = {
  id: 1,
  institution: "Brown University",
  program: "Sc.B. Mathematics-Computer Science",
  location: "Providence, RI",
  start: "2023-09",
  end: "2027-05",
  notes: ["Dean's list"],
  courses: ["CSCI 0300 Fundamentals of Computer Systems"],
};

describe("parseEducation", () => {
  it("accepts a well-formed payload", () => {
    expect(parseEducation([valid])).toEqual([valid]);
  });

  it("accepts an empty list and an ongoing item", () => {
    expect(parseEducation([])).toEqual([]);
    expect(parseEducation([{ ...valid, end: null, location: null }])[0]?.end).toBeNull();
  });

  it.each([
    ["not an array", { ...valid }],
    ["missing program", [{ ...valid, program: undefined }]],
    ["numeric institution", [{ ...valid, institution: 42 }]],
    ["non-string course", [{ ...valid, courses: ["ok", 3] }]],
    ["missing notes", [{ ...valid, notes: undefined }]],
    ["full date instead of month", [{ ...valid, start: "2023-09-01" }]],
    ["malformed end", [{ ...valid, end: "soon" }]],
  ])("rejects %s", (_label, payload) => {
    expect(() => parseEducation(payload)).toThrow();
  });
});
