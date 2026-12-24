/**
 * Returns true strictly for plain objects ({} or Object.create(null)).
 * Preserves Date instances, Firestore FieldValue sentinels (e.g. deleteField()),
 * GeoPoint, Timestamp, etc. without corrupting them into empty objects.
 */
function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== "object") return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * Recursively strips `undefined` properties from plain objects and `undefined`
 * entries from arrays without mutating the original input.
 *
 * Strictly preserves:
 * - `null`
 * - `false`
 * - `0` / `-0`
 * - `""` (empty string)
 * - `Date` objects and Firestore sentinel/class instances (e.g. `deleteField()`)
 */
export function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    const cleaned = value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefinedDeep(item));
    return cleaned as unknown as T;
  }

  if (value instanceof Date) {
    return new Date(value.getTime()) as unknown as T;
  }

  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      if (entry === undefined) continue;
      out[key] = stripUndefinedDeep(entry);
    }
    return out as T;
  }

  return value;
}

/**
 * Returns a copy of a Record with specified keys cleanly omitted (no `undefined` values).
 */
export function omitRecordKeys<T>(
  record: Record<string, T>,
  keysToRemove: ReadonlyArray<string>
): Record<string, T> {
  const removeSet = new Set(keysToRemove);
  const out: Record<string, T> = {};
  for (const [key, value] of Object.entries(record)) {
    if (!removeSet.has(key) && value !== undefined) {
      out[key] = value;
    }
  }
  return out;
}
