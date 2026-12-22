import { describe, expect, it } from "vitest";

interface Rule {
  source: string;
  destination?: string;
  headers?: { key: string; value: string }[];
}

// Vite imports JSON natively; glob keeps it typed without Node's fs types.
const [config] = Object.values(import.meta.glob("../../../vercel.json", { eager: true, import: "default" })) as [{
  outputDirectory: string;
  rewrites: Rule[];
  headers: Rule[];
}];

/** Vercel sources are path-to-regexp patterns; ours only use literal paths and "(.*)". */
const matches = (source: string, path: string) => new RegExp(`^${source.replace("(.*)", ".*")}$`).test(path);
const headersFor = (path: string) =>
  Object.fromEntries(config.headers.filter((r) => matches(r.source, path)).flatMap((r) => r.headers ?? []).map((h) => [h.key, h.value]));

describe("vercel.json", () => {
  it("serves the Vite build output", () => {
    expect(config.outputDirectory).toBe("dist");
  });

  it.each(["/lfs", "/some/typo", "/"])("falls back to the SPA for %s", (path) => {
    expect(config.rewrites.find((r) => matches(r.source, path))?.destination).toBe("/index.html");
  });

  it("does not proxy the API: the browser calls the API domain directly", () => {
    expect(config.rewrites.some((r) => r.destination?.startsWith("http"))).toBe(false);
  });

  it("sends security headers on every response", () => {
    const headers = headersFor("/");
    expect(headers["X-Content-Type-Options"]).toBe("nosniff");
    expect(headers["X-Frame-Options"]).toBe("DENY");
    expect(headers["Referrer-Policy"]).toBeTruthy();
  });

  it("caches hashed assets forever but not the HTML", () => {
    expect(headersFor("/assets/index-abc123.js")["Cache-Control"]).toContain("immutable");
    expect(headersFor("/")["Cache-Control"]).toBeUndefined();
  });

  it("keeps the admin page out of search engines", () => {
    expect(headersFor("/lfs")["X-Robots-Tag"]).toContain("noindex");
    expect(headersFor("/")["X-Robots-Tag"]).toBeUndefined();
  });
});
