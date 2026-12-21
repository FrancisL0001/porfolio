import { describe, expect, it } from "vitest";
import { applyTheme, readStoredTheme, resolveTheme } from "../../../src/frontend/theme/theme";

describe("resolveTheme", () => {
  it("defaults to dark when nothing is stored", () => {
    expect(resolveTheme(null)).toBe("dark");
  });

  it("honors a stored light preference", () => {
    expect(resolveTheme("light")).toBe("light");
  });

  it.each(["", "LIGHT", "blue", "null", "<script>"])("falls back to dark for invalid value %j", (value) => {
    expect(resolveTheme(value)).toBe("dark");
  });
});

describe("applyTheme / readStoredTheme", () => {
  it("persists the choice and sets it on <html>", () => {
    applyTheme("light");
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(readStoredTheme()).toBe("light");
  });
});
