import { describe, expect, it } from "vitest";
import { parseExperiences } from "../../../src/frontend/data/experiences";

const valid = {
  id: 1,
  organization: "Org",
  role: "Role",
  location: null,
  start: "2026-05",
  end: null,
  bullets: ["a"],
  tech: ["Python"],
};

describe("parseExperiences", () => {
  it("accepts a well-formed payload", () => {
    expect(parseExperiences([valid])).toEqual([valid]);
  });

  it("accepts an empty list", () => {
    expect(parseExperiences([])).toEqual([]);
  });

  it.each([
    ["not an array", { ...valid }],
    ["missing role", [{ ...valid, role: undefined }]],
    ["numeric organization", [{ ...valid, organization: 42 }]],
    ["non-string bullet", [{ ...valid, bullets: ["ok", 3] }]],
    ["full date instead of month", [{ ...valid, start: "2026-05-01" }]],
    ["month 13", [{ ...valid, start: "2026-13" }]],
    ["malformed end", [{ ...valid, end: "soon" }]],
  ])("rejects %s", (_label, payload) => {
    expect(() => parseExperiences(payload)).toThrow();
  });
});
