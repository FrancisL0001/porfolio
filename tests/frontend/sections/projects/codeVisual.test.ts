import { describe, expect, it } from "vitest";
import { toIdentifier } from "../../../../src/frontend/sections/projects/CodeVisual";

describe("toIdentifier", () => {
  it.each([
    ["Trackable", "trackable"],
    ["Document Search & Tagging", "documentSearchTagging"],
    ["3D Engine", "_3dEngine"],
    ["!!!", "project"],
  ])("%j → %j", (title, id) => {
    expect(toIdentifier(title)).toBe(id);
  });
});
