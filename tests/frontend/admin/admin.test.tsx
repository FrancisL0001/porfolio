import { describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderApp } from "../renderApp";

type Method = "GET" | "POST" | "DELETE";
type Handler = (init: RequestInit) => Response | Promise<Response>;

const noContent = () => new Response(null, { status: 204 });
const status = (code: number) => () => new Response(JSON.stringify({ detail: "x" }), { status: code });
const offline = () => Promise.reject(new TypeError("Failed to fetch"));

/** Stub /lfs/session by method; returns the recorded calls. Anything else fails like a dead network. */
function stubSession(handlers: Partial<Record<Method, Handler>>) {
  const calls: { method: Method; init: RequestInit }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit = {}) => {
      const method = (init.method ?? "GET") as Method;
      const handler = handlers[method];
      if (url.endsWith("/lfs/session") && handler) {
        calls.push({ method, init });
        return handler(init);
      }
      throw new TypeError(`network disabled in tests: ${method} ${url}`);
    }),
  );
  return calls;
}

const passwordField = () => screen.findByLabelText("Password");

async function signInWith(password: string) {
  await userEvent.type(await passwordField(), password);
  await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
}

describe("admin session gate", () => {
  it("renders outside the public layout and asks search engines not to index it", async () => {
    stubSession({ GET: status(401) });
    renderApp("/lfs");
    await passwordField();
    expect(screen.queryByRole("navigation", { name: "Main" })).toBeNull();
    expect(document.querySelector('meta[name="robots"]')?.getAttribute("content")).toContain("noindex");
  });

  it("goes straight to the dashboard with an existing session", async () => {
    stubSession({ GET: noContent });
    renderApp("/lfs");
    expect(await screen.findByRole("button", { name: "Sign out" })).toBeTruthy();
    expect(screen.queryByLabelText("Password")).toBeNull();
  });

  it("offers a working retry when the server is unreachable", async () => {
    let up = false;
    stubSession({ GET: () => (up ? noContent() : offline()) });
    renderApp("/lfs");
    expect((await screen.findByRole("alert")).textContent).toMatch(/couldn't reach the server/i);
    up = true;
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByRole("button", { name: "Sign out" })).toBeTruthy();
  });
});

describe("admin login", () => {
  it("uses a labelled, required password field that password managers recognise", async () => {
    stubSession({ GET: status(401) });
    renderApp("/lfs");
    const field = await passwordField();
    expect(field.getAttribute("type")).toBe("password");
    expect(field.getAttribute("autocomplete")).toBe("current-password");
    expect(field.hasAttribute("required")).toBe(true);
  });

  it("sends only the password and shows the dashboard on success", async () => {
    const calls = stubSession({ GET: status(401), POST: noContent });
    renderApp("/lfs");
    await signInWith("hunter2 hunter2");
    expect(await screen.findByRole("button", { name: "Sign out" })).toBeTruthy();
    const post = calls.find((c) => c.method === "POST");
    expect(JSON.parse(String(post?.init.body))).toEqual({ password: "hunter2 hunter2" });
  });

  it("clears and refocuses the field after a wrong password", async () => {
    stubSession({ GET: status(401), POST: status(401) });
    renderApp("/lfs");
    await signInWith("nope");
    expect((await screen.findByRole("alert")).textContent).toBe("Wrong password.");
    const field = await passwordField();
    expect((field as HTMLInputElement).value).toBe("");
    expect(document.activeElement).toBe(field);
    expect(field.getAttribute("aria-invalid")).toBe("true");
  });

  it.each([
    [429, /too many attempts/i],
    [503, /isn't set up/i],
    [500, /something went wrong/i],
  ])("explains a %i response", async (code, message) => {
    stubSession({ GET: status(401), POST: status(code) });
    renderApp("/lfs");
    await signInWith("whatever");
    expect((await screen.findByRole("alert")).textContent).toMatch(message);
  });

  it("explains a network failure", async () => {
    stubSession({ GET: status(401), POST: offline });
    renderApp("/lfs");
    await signInWith("whatever");
    expect((await screen.findByRole("alert")).textContent).toMatch(/couldn't reach the server/i);
  });
});

describe("admin sign out", () => {
  it("ends the session on the server and returns to the login form", async () => {
    const calls = stubSession({ GET: noContent, DELETE: noContent });
    renderApp("/lfs");
    await userEvent.click(await screen.findByRole("button", { name: "Sign out" }));
    expect(await passwordField()).toBeTruthy();
    expect(calls.some((c) => c.method === "DELETE")).toBe(true);
  });

  it("never stays signed in when the sign-out request fails", async () => {
    stubSession({ GET: noContent, DELETE: offline });
    renderApp("/lfs");
    await userEvent.click(await screen.findByRole("button", { name: "Sign out" }));
    await waitFor(() => expect(screen.queryByRole("button", { name: "Sign out" })).toBeNull());
    expect(await passwordField()).toBeTruthy();
  });
});
