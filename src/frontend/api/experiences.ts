import { apiRequest } from "./client";
import { asArray, asNullableString, asNumber, asRecord, asString, asStringArray } from "./validate";

/** "YYYY-MM", as the API sends it. */
export type MonthString = string;

export interface Experience {
  id: number;
  organization: string;
  role: string;
  location: string | null;
  start: MonthString;
  end: MonthString | null; // null = ongoing
  bullets: string[];
  tech: string[];
}

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

function asMonth(value: unknown, what: string): MonthString {
  const month = asString(value, what);
  if (!MONTH.test(month)) throw new TypeError(`${what} must be YYYY-MM`);
  return month;
}

export function parseExperience(value: unknown): Experience {
  const r = asRecord(value, "experience");
  return {
    id: asNumber(r.id, "id"),
    organization: asString(r.organization, "organization"),
    role: asString(r.role, "role"),
    location: asNullableString(r.location, "location"),
    start: asMonth(r.start, "start"),
    end: r.end === null ? null : asMonth(r.end, "end"),
    bullets: asStringArray(r.bullets, "bullets"),
    tech: asStringArray(r.tech, "tech"),
  };
}

export function parseExperiences(value: unknown): Experience[] {
  return asArray(value, "experiences").map(parseExperience);
}

export function fetchExperiences(signal?: AbortSignal): Promise<Experience[]> {
  return apiRequest("/experiences", parseExperiences, { signal });
}
