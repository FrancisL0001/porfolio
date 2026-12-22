/**
 * One spec per content type drives parsing the admin API, building the edit form,
 * and turning the form back into a request body, so the three never drift apart.
 */
import { ApiError } from "../data/client";
import { asArray, asNullableMonth, asNullableString, asNumber, asRecord, asStringArray } from "../data/validate";

export type FieldKind =
  | "text" // single line
  | "textarea" // multi-line text
  | "url" // absolute http(s) link
  | "month" // "YYYY-MM"
  | "lines" // string[]: one per line
  | "tags" // string[]: comma-separated
  | "checkbox";

export interface FieldSpec {
  name: string;
  label: string;
  kind: FieldKind;
  required?: boolean;
  maxLength?: number;
  hint?: string;
}

export type FormValues = Record<string, string | boolean>;
export type AdminItem = { id: number; published: boolean } & Record<string, unknown>;

function parseField(field: FieldSpec, value: unknown): unknown {
  switch (field.kind) {
    case "checkbox":
      if (typeof value !== "boolean") throw new TypeError(`${field.name} must be a boolean`);
      return value;
    case "lines":
    case "tags":
      return asStringArray(value, field.name);
    case "month":
      return asNullableMonth(value, field.name);
    default:
      return asNullableString(value, field.name);
  }
}

export function parseItem(fields: readonly FieldSpec[], value: unknown): AdminItem {
  const record = asRecord(value, "item");
  const item: Record<string, unknown> = { id: asNumber(record.id, "id") };
  for (const field of fields) item[field.name] = parseField(field, record[field.name]);
  if (typeof item.published !== "boolean") throw new TypeError("published must be a boolean");
  return item as AdminItem;
}

export function emptyValues(fields: readonly FieldSpec[]): FormValues {
  return Object.fromEntries(fields.map((f) => [f.name, f.kind === "checkbox" ? false : ""]));
}

export function toValues(fields: readonly FieldSpec[], item: AdminItem): FormValues {
  return Object.fromEntries(
    fields.map((f) => {
      const value = item[f.name];
      if (f.kind === "checkbox") return [f.name, value === true];
      if (f.kind === "lines") return [f.name, (value as string[]).join("\n")];
      if (f.kind === "tags") return [f.name, (value as string[]).join(", ")];
      return [f.name, typeof value === "string" ? value : ""];
    }),
  );
}

const split = (text: string, separator: string | RegExp) =>
  text
    .split(separator)
    .map((part) => part.trim())
    .filter(Boolean);

export function toBody(fields: readonly FieldSpec[], values: FormValues): Record<string, unknown> {
  return Object.fromEntries(
    fields.map((f) => {
      const value = values[f.name];
      if (f.kind === "checkbox") return [f.name, value === true];
      const text = typeof value === "string" ? value : "";
      if (f.kind === "lines") return [f.name, split(text, /\r?\n/)];
      if (f.kind === "tags") return [f.name, split(text, ",")];
      // Blank optional text is "not set". Blank required text is sent as-is so the server names the field.
      return [f.name, text.trim() === "" && !f.required ? null : text.trim()];
    }),
  );
}

export interface FormErrors {
  fields: Record<string, string>;
  form: string | null;
}

/** Spread a FastAPI error onto the form: field errors by name, everything else above the form. */
export function formErrors(error: ApiError): FormErrors {
  const result: FormErrors = { fields: {}, form: null };
  try {
    const detail = asRecord(error.body, "body").detail;
    if (typeof detail === "string") return { ...result, form: detail };
    for (const entry of asArray(detail, "detail")) {
      const record = asRecord(entry, "entry");
      const message = String(record.msg ?? "Invalid value.").replace(/^Value error, /, "");
      const field = asArray(record.loc, "loc")[1];
      if (typeof field === "string") result.fields[field] ??= message;
      else result.form ??= message;
    }
  } catch {
    result.form = "The server rejected this.";
  }
  return result;
}
