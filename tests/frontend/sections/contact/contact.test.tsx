import { afterEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderApp } from "../../renderApp";
import { CONTACT_LIMITS } from "../../../../src/frontend/data/contact";

type Handler = (init: RequestInit) => Promise<Response>;

/** Stub POST /contact; other sections' requests fail (their API-down path). Returns the contact calls. */
function stubContact(handler: Handler) {
  const calls: RequestInit[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit = {}) => {
      if (url.endsWith("/contact") && init.method === "POST") {
        calls.push(init);
        return handler(init);
      }
      throw new TypeError(`network disabled in tests: ${url}`);
    }),
  );
  return calls;
}

afterEach(() => vi.unstubAllGlobals());

const form = () => screen.getByRole("form", { name: "Contact form" });
const region = () => screen.getByRole("region", { name: "Contact" });

async function fillValid() {
  await userEvent.type(within(form()).getByLabelText("Name"), "Ada");
  await userEvent.type(within(form()).getByLabelText("Email"), "ada@example.com");
  await userEvent.type(within(form()).getByLabelText("Message"), "Hello there, let's talk.");
}

const submit = () => userEvent.click(within(form()).getByRole("button", { name: /send message/i }));

describe("contact form", () => {
  it("labels every field and mirrors the API's limits", () => {
    renderApp("/");
    const name = within(form()).getByLabelText("Name");
    const email = within(form()).getByLabelText("Email");
    const message = within(form()).getByLabelText("Message");
    for (const el of [name, email, message]) expect(el.hasAttribute("required")).toBe(true);
    expect(name.getAttribute("maxlength")).toBe(String(CONTACT_LIMITS.nameMax));
    expect(email.getAttribute("type")).toBe("email");
    expect(message.getAttribute("minlength")).toBe(String(CONTACT_LIMITS.messageMin));
    expect(message.getAttribute("maxlength")).toBe(String(CONTACT_LIMITS.messageMax));
  });

  it("hides the honeypot from people and assistive tech", () => {
    renderApp("/");
    const honeypot = document.getElementById("contact-website") as HTMLInputElement;
    expect(honeypot.tabIndex).toBe(-1);
    expect(honeypot.closest("[aria-hidden='true']")).not.toBeNull();
    expect(within(form()).queryByRole("textbox", { name: /website/i })).toBeNull();
  });

  it("sends exactly the form fields, shows progress, then a focused confirmation", async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    const calls = stubContact(async () => {
      await gate;
      return Response.json({ status: "received" }, { status: 201 });
    });
    renderApp("/");
    await fillValid();
    await submit();

    const button = within(form()).getByRole("button", { name: /sending/i });
    expect((button as HTMLButtonElement).disabled).toBe(true);
    expect(within(button).getByTestId("progress-bar")).toBeTruthy();

    release();
    const confirmation = await within(region()).findByRole("status", {}, { timeout: 2000 });
    expect(confirmation.textContent).toMatch(/on its way/);
    await waitFor(() => expect(document.activeElement).toBe(confirmation));

    expect(calls).toHaveLength(1);
    expect(JSON.parse(calls[0]!.body as string)).toEqual({
      name: "Ada",
      email: "ada@example.com",
      message: "Hello there, let's talk.",
      website: "",
    });
  });

  it("lets you send another message after success, starting from an empty form", async () => {
    stubContact(async () => Response.json({ status: "received" }, { status: 201 }));
    renderApp("/");
    await fillValid();
    await submit();
    await userEvent.click(await within(region()).findByRole("button", { name: /send another/i }, { timeout: 2000 }));
    expect((within(form()).getByLabelText("Name") as HTMLInputElement).value).toBe("");
  });

  it("does not double-submit while a request is in flight", async () => {
    const calls = stubContact(() => new Promise(() => {}));
    renderApp("/");
    await fillValid();
    await submit();
    await userEvent.click(within(form()).getByRole("button", { name: /sending/i }));
    expect(calls).toHaveLength(1);
  });

  it("maps 422 errors onto fields and keeps what was typed", async () => {
    stubContact(async () =>
      Response.json({ detail: [{ loc: ["body", "email"], msg: "bad" }] }, { status: 422 }),
    );
    renderApp("/");
    await fillValid();
    await submit();

    const email = within(form()).getByLabelText("Email");
    await waitFor(() => expect(email.getAttribute("aria-invalid")).toBe("true"));
    const describedBy = email.getAttribute("aria-describedby")!;
    expect(document.getElementById(describedBy)!.textContent).toMatch(/valid email/);
    expect(within(form()).getByLabelText("Name").getAttribute("aria-invalid")).toBe("false");
    expect((within(form()).getByLabelText("Message") as HTMLTextAreaElement).value).toBe("Hello there, let's talk.");
  });

  it("clears a field's error once it is edited", async () => {
    stubContact(async () => Response.json({ detail: [{ loc: ["body", "email"] }] }, { status: 422 }));
    renderApp("/");
    await fillValid();
    await submit();
    const email = within(form()).getByLabelText("Email");
    await waitFor(() => expect(email.getAttribute("aria-invalid")).toBe("true"));
    await userEvent.type(email, "m");
    expect(email.getAttribute("aria-invalid")).toBe("false");
  });

  it.each([
    [429, /try again in a while/i],
    [500, /couldn't send/i],
  ])("explains a %i response and re-enables the form", async (status, text) => {
    stubContact(async () => new Response("", { status }));
    renderApp("/");
    await fillValid();
    await submit();
    expect((await within(form()).findByRole("alert")).textContent).toMatch(text);
    expect((within(form()).getByRole("button", { name: /send message/i }) as HTMLButtonElement).disabled).toBe(false);
  });

  it("explains a network failure", async () => {
    stubContact(async () => {
      throw new TypeError("Failed to fetch");
    });
    renderApp("/");
    await fillValid();
    await submit();
    expect((await within(form()).findByRole("alert")).textContent).toMatch(/couldn't send/i);
  });
});
