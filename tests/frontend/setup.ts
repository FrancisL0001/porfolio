import { afterEach, beforeEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";
import { installMatchMedia, setMediaQueries } from "./media";

installMatchMedia();

beforeEach(() => {
  // No real network in tests. Tests that need data stub fetch themselves;
  // everything else sees a network failure (the API-down path).
  vi.stubGlobal("fetch", vi.fn(async () => {
    throw new TypeError("network disabled in tests");
  }));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
  document.documentElement.dataset.theme = "dark";
  setMediaQueries([]);
});
