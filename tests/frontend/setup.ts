import { afterEach, beforeEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";
import { installMatchMedia, setMediaQueries } from "./media";

installMatchMedia();

// jsdom lacks these browser APIs. Minimal stand-ins: the real ones add focus trapping
// and top-layer rendering, which tests do not depend on.
HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.open = true;
};
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
  this.open = false;
};
Element.prototype.setPointerCapture ??= () => {};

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
