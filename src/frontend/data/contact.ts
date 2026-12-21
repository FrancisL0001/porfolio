import { ApiError, apiRequest } from "./client";
import { asArray, asRecord } from "./validate";

/** Mirrors app/schemas/contact.py. The server is the authority; these only guide the form. */
export const CONTACT_LIMITS = {
  nameMax: 100,
  emailMax: 254,
  messageMin: 10,
  messageMax: 5000,
} as const;

export type ContactField = "name" | "email" | "message";

export interface ContactPayload {
  name: string;
  email: string;
  message: string;
  /** Honeypot: always empty for people. */
  website: string;
}

function parseAck(data: unknown): "received" {
  if (asRecord(data, "ack").status !== "received") throw new TypeError("unexpected ack");
  return "received";
}

export function sendContact(payload: ContactPayload): Promise<"received"> {
  return apiRequest("/contact", parseAck, { method: "POST", body: payload });
}

const FIELD_MESSAGES: Record<ContactField, string> = {
  name: `Enter your name (up to ${CONTACT_LIMITS.nameMax} characters).`,
  email: "Enter a valid email address.",
  message: `Write between ${CONTACT_LIMITS.messageMin} and ${CONTACT_LIMITS.messageMax} characters.`,
};

/**
 * Map a FastAPI 422 body onto form fields. Uses our own wording, not the server's,
 * so messages stay friendly and never echo raw validator output.
 */
export function fieldErrors(error: ApiError): Partial<Record<ContactField, string>> {
  if (error.status !== 422) return {};
  const errors: Partial<Record<ContactField, string>> = {};
  try {
    for (const item of asArray(asRecord(error.body, "body").detail, "detail")) {
      const loc = asArray(asRecord(item, "item").loc, "loc");
      const field = loc[loc.length - 1];
      if (field === "name" || field === "email" || field === "message") errors[field] = FIELD_MESSAGES[field];
    }
  } catch {
    return {};
  }
  return errors;
}
