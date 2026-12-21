import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";
import { installMatchMedia, setMediaQueries } from "./media";

installMatchMedia();

afterEach(() => {
  cleanup();
  localStorage.clear();
  document.documentElement.dataset.theme = "dark";
  setMediaQueries([]);
});
