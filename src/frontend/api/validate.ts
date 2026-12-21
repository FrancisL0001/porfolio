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
