import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, apiRequest } from "../../../src/frontend/data/client";

const parseName = (data: unknown): { name: string } => {
  if (typeof data === "object" && data !== null && typeof (data as { name?: unknown }).name === "string") {
    return { name: (data as { name: string }).name };
  }
  throw new Error("bad shape");
};

function mockFetch(impl: () => Promise<Response>) {
  const spy = vi.fn(impl);
  vi.stubGlobal("fetch", spy);
  return spy;
}

afterEach(() => vi.unstubAllGlobals());

describe("apiRequest", () => {
  it("returns parsed data for a valid response", async () => {
    mockFetch(async () => Response.json({ name: "trackable" }));
    await expect(apiRequest("/projects/1", parseName)).resolves.toEqual({ name: "trackable" });
  });

  it("sends JSON bodies and includes credentials", async () => {
    const spy = mockFetch(async () => Response.json({ name: "x" }));
    await apiRequest("/contact", parseName, { method: "POST", body: { a: 1 } });
    const [url, init] = spy.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/contact");
    expect(init.credentials).toBe("include");
    expect(init.body).toBe('{"a":1}');
  });

  it("turns a network failure into ApiError with null status", async () => {
    mockFetch(async () => {
      throw new TypeError("Failed to fetch");
    });
    await expect(apiRequest("/x", parseName)).rejects.toMatchObject({ name: "ApiError", status: null });
  });

  it("turns non-2xx into ApiError with that status", async () => {
    mockFetch(async () => new Response("nope", { status: 500 }));
    await expect(apiRequest("/x", parseName)).rejects.toMatchObject({ status: 500 });
  });

  it("rejects malformed JSON as ApiError", async () => {
    mockFetch(async () => new Response("{not json", { status: 200 }));
    await expect(apiRequest("/x", parseName)).rejects.toBeInstanceOf(ApiError);
  });

  it("rejects a response with the wrong shape as ApiError", async () => {
    mockFetch(async () => Response.json({ title: 42 }));
    await expect(apiRequest("/x", parseName)).rejects.toMatchObject({ message: "Unexpected response shape" });
  });
});
