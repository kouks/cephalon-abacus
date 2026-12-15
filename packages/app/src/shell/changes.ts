const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * What a value changes from a base: nothing where they are the same, an object's keys that differ,
 * each its own change, and `null` for a key it lacks, which no schema of ours uses. Anything else,
 * an array too, is written whole.
 */
export const changesFrom = (value: unknown, base: unknown): unknown => {
  if (!isRecord(value) || !isRecord(base)) {
    return JSON.stringify(value) === JSON.stringify(base) ? undefined : value;
  }
  const keys = [...new Set([...Object.keys(base), ...Object.keys(value)])];
  const changes = keys.flatMap((key) => {
    if (!(key in value)) return [[key, null]];
    const change = changesFrom(value[key], base[key]);
    return change === undefined ? [] : [[key, change]];
  });
  return changes.length === 0 ? undefined : Object.fromEntries(changes);
};

/** The base with the changes laid over it, a key whose change is `null` taken out. */
export const withChanges = (base: unknown, changes: unknown): unknown => {
  if (changes === undefined) return base;
  if (!isRecord(changes) || !isRecord(base)) return changes;
  const keys = [...new Set([...Object.keys(base), ...Object.keys(changes)])];
  return Object.fromEntries(
    keys.flatMap((key) =>
      changes[key] === null ? [] : [[key, withChanges(base[key], changes[key])]],
    ),
  );
};
