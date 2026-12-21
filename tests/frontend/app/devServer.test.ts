import { describe, expect, it } from "vitest";

/**
 * Regression (see testing.md): the Vite dev server serves source modules at URLs
 * mirroring their path under src/frontend, and proxies anything starting with
 * API_PREFIX to FastAPI. A served file whose URL starts with that prefix
 * (e.g. src/frontend/api/client.ts → /api/client.ts) gets proxied and 404s.
 *
 * Keep API_PREFIX in sync with the `server.proxy` key in vite.config.ts.
 */
const API_PREFIX = "/api";

function servedUrls(files: Record<string, unknown>, root: string): string[] {
  return Object.keys(files).map((path) => path.slice(root.length));
}

const sourceUrls = servedUrls(import.meta.glob("../../../src/frontend/**/*"), "../../../src/frontend");
const publicUrls = servedUrls(import.meta.glob("../../../public/**/*"), "../../../public");

describe("dev server URL space", () => {
  it("finds the files it is checking (guards against a vacuous pass)", () => {
    expect(sourceUrls).toContain("/main.tsx");
    expect(publicUrls).toContain("/resume.pdf");
  });

  it.each([
    ["source modules", sourceUrls],
    ["public files", publicUrls],
  ])("has no %s under the proxied API prefix", (_label, urls) => {
    expect(urls.filter((url) => url.startsWith(API_PREFIX))).toEqual([]);
  });
});
