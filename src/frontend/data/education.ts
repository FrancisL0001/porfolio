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

export interface Education {
  id: number;
  institution: string;
  program: string;
  location: string | null;
  start: MonthString;
  end: MonthString | null; // null = ongoing; a future month = expected
  notes: string[];
  courses: string[];
}

export function parseEducationItem(value: unknown): Education {
  const r = asRecord(value, "education");
  return {
    id: asNumber(r.id, "id"),
    institution: asString(r.institution, "institution"),
    program: asString(r.program, "program"),
    location: asNullableString(r.location, "location"),
    start: asMonth(r.start, "start"),
    end: asNullableMonth(r.end, "end"),
    notes: asStringArray(r.notes, "notes"),
    courses: asStringArray(r.courses, "courses"),
  };
}

export function parseEducation(value: unknown): Education[] {
  return asArray(value, "education").map(parseEducationItem);
}

export function fetchEducation(signal?: AbortSignal): Promise<Education[]> {
  return apiRequest("/education", parseEducation, { signal });
}
