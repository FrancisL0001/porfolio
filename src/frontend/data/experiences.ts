import { apiRequest } from "./client";
import {
  asArray,
  asMonth,
  asNullableMonth,
  asNullableString,
  asNumber,
  asRecord,
  asString,
  asStringArray,
  type MonthString,
} from "./validate";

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

export function parseExperience(value: unknown): Experience {
  const r = asRecord(value, "experience");
  return {
    id: asNumber(r.id, "id"),
    organization: asString(r.organization, "organization"),
    role: asString(r.role, "role"),
    location: asNullableString(r.location, "location"),
    start: asMonth(r.start, "start"),
    end: asNullableMonth(r.end, "end"),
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
