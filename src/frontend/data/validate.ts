/** Small runtime validators for API payloads. Each throws on a mismatch; apiRequest turns that into an ApiError. */

export type JsonRecord = Record<string, unknown>;

export function asRecord(value: unknown, what = "value"): JsonRecord {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new TypeError(`${what} must be an object`);
  }
  return value as JsonRecord;
}

export function asArray(value: unknown, what = "value"): unknown[] {
  if (!Array.isArray(value)) throw new TypeError(`${what} must be an array`);
  return value;
}

export function asString(value: unknown, what = "value"): string {
  if (typeof value !== "string") throw new TypeError(`${what} must be a string`);
  return value;
}

export function asNullableString(value: unknown, what = "value"): string | null {
  return value === null ? null : asString(value, what);
}

export function asNumber(value: unknown, what = "value"): number {
  if (typeof value !== "number" || !Number.isFinite(value)) throw new TypeError(`${what} must be a number`);
  return value;
}

export function asStringArray(value: unknown, what = "value"): string[] {
  return asArray(value, what).map((item, i) => asString(item, `${what}[${i}]`));
}

/** "YYYY-MM", as the API sends month-precision dates. */
export type MonthString = string;

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

export function asMonth(value: unknown, what = "value"): MonthString {
  const month = asString(value, what);
  if (!MONTH.test(month)) throw new TypeError(`${what} must be YYYY-MM`);
  return month;
}

export function asNullableMonth(value: unknown, what = "value"): MonthString | null {
  return value === null ? null : asMonth(value, what);
}

/**
 * An absolute http(s) URL, or null. Anything else (javascript:, data:, garbage) becomes
 * null instead of failing the whole payload: a bad link should vanish, not break the page.
 */
export function asSafeLink(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

/** Like asSafeLink, but also allows site-relative paths such as "/projects/shot.png". */
export function asSafeImageSrc(value: unknown): string | null {
  if (typeof value === "string" && value.startsWith("/") && !value.startsWith("//")) return value;
  return asSafeLink(value);
}
