import { describe, expect, it } from "vitest";
import { parseProjects } from "../../../src/frontend/data/projects";

const raw = {
  id: 1,
  title: "T",
  summary: "S",
  bullets: [],
  tech: [],
  repo_url: "https://github.com/x/y",
  demo_url: null,
  image_url: "/projects/shot.png",
  image_alt: "Screenshot of T",
  start: "2026-05",
  end: null,
};

describe("parseProjects", () => {
  it("maps the API payload to the app shape", () => {
    const [p] = parseProjects([raw]);
    expect(p).toMatchObject({
      repoUrl: "https://github.com/x/y",
      demoUrl: null,
      image: { src: "/projects/shot.png", alt: "Screenshot of T" },
      start: "2026-05",
      end: null,
    });
  });

  it.each(["javascript:alert(1)", "data:text/html,hi", "//evil.example/x", "not a url"])(
    "drops unsafe link %j instead of rendering it",
    (url) => {
      const [p] = parseProjects([{ ...raw, repo_url: url, image_url: url }]);
      expect(p!.repoUrl).toBeNull();
      expect(p!.image).toBeNull();
    },
  );

  it("drops an image that has no alt text", () => {
    const [p] = parseProjects([{ ...raw, image_alt: null }]);
    expect(p!.image).toBeNull();
  });

  it.each([
    ["missing title", { ...raw, title: undefined }],
    ["bad month", { ...raw, start: "May 2026" }],
    ["non-array tech", { ...raw, tech: "Python" }],
  ])("rejects %s", (_label, item) => {
    expect(() => parseProjects([item])).toThrow();
  });
});
