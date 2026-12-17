import type { LuaTable, LuaValue } from './lua';

/** What the importer couldn't map, by weapon and field, for a person to write as an override. */
export type Note = { readonly weapon: string; readonly field: string; readonly value: string };

/** The notes of one weapon. */
export type Notes = {
  readonly add: (field: string, value: unknown) => void;
};

export const notesFor = (weapon: string, into: Note[]): Notes => ({
  add: (field, value) => {
    into.push({ weapon, field, value: JSON.stringify(value) });
  },
});

export const isList = (value: LuaValue | undefined): value is readonly LuaValue[] =>
  Array.isArray(value);

export const isTable = (value: LuaValue | undefined): value is LuaTable =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const numberAt = (table: LuaTable, key: string): number | undefined => {
  const value = table[key];
  return typeof value === 'number' ? value : undefined;
};

export const stringAt = (table: LuaTable, key: string): string | undefined => {
  const value = table[key];
  return typeof value === 'string' ? value : undefined;
};

/** An entry's `InternalName`, absent where it is missing or empty: new items have none yet. */
export const internalNameAt = (table: LuaTable): string | undefined => {
  const name = stringAt(table, 'InternalName');
  return name === '' ? undefined : name;
};

/** A field's words as a slug, absent where it is missing or blank. */
export const slugAt = (table: LuaTable, key: string): string | undefined => {
  const slug = slugOf(stringAt(table, key) ?? '');
  return slug === '' ? undefined : slug;
};

export const tableAt = (table: LuaTable, key: string): LuaTable | undefined => {
  const value = table[key];
  return isTable(value) ? value : undefined;
};

/** A list, or an empty table, which Lua can't tell from one. */
export const listAt = (table: LuaTable, key: string): readonly LuaValue[] => {
  const value = table[key];
  return isList(value) ? value : [];
};

/** Each entry of a keyed table that is a table itself. */
export const tablesIn = (value: LuaValue): readonly (readonly [string, LuaTable])[] =>
  isTable(value)
    ? Object.entries(value).flatMap(([key, entry]) =>
        isTable(entry) ? [[key, entry] as const] : [],
      )
    : [];

/** A field only where it has a value. */
export const field = <V>(key: string, value: V | undefined): Readonly<Record<string, V>> =>
  value === undefined ? {} : { [key]: value };

/** The wiki's word for something, in ours, or a note that it has no rule. */
export const lookup = <T>(
  words: Readonly<Record<string, T>>,
  word: string | undefined,
  { notes, at }: { readonly notes: Notes; readonly at: string },
): T | undefined => {
  const found = word === undefined ? undefined : words[word];
  if (found === undefined) notes.add(at, word ?? null);
  return found;
};

/** A lower-kebab slug, as library ids are: an apostrophe joins its words (Hell's → hells). */
export const slugOf = (name: string): string =>
  name
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
