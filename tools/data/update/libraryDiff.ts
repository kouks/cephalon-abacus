import type { LibraryFile } from '#data/load/readItems.ts';

type Item = Readonly<Record<string, unknown>>;

/** An item of the library: its kind (the folder it is in, or a reference file's name) and id. */
export type Entry = { readonly kind: string; readonly id: string; readonly name: string };

/** A field that changed: its path in the item, and its values before and after, as JSON. */
export type FieldChange = {
  readonly path: string;
  readonly before: string;
  readonly after: string;
};

export type LibraryDiff = {
  readonly added: readonly Entry[];
  readonly removed: readonly Entry[];
  readonly changed: readonly (Entry & { readonly fields: readonly FieldChange[] })[];
};

/** Fields every update stamps anew: a change to them is no news. */
const STAMPED = new Set(['gameVersion']);

const kindOf = (file: string) => file.split('/')[0]?.replace(/\.json$/, '') ?? file;

const entriesOf = (files: readonly LibraryFile[]) => {
  const entries = new Map<string, Entry & { readonly item: Item }>();
  for (const { path, text } of files) {
    const { items } = JSON.parse(text) as { items: Item[] };
    for (const item of items) {
      const [kind, id] = [kindOf(path), String(item['id'])];
      const name = typeof item['name'] === 'string' ? item['name'] : id;
      entries.set(`${kind}/${id}`, { kind, id, name, item });
    }
  }
  return entries;
};

const isItem = (value: unknown): value is Item =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** A list of items with ids is keyed by them, so a new attack doesn't shift the others. */
const keyed = (value: unknown): Item | undefined => {
  if (!Array.isArray(value) || value.length === 0) return undefined;
  const items = value.filter(isItem);
  if (items.length !== value.length || items.some((item) => typeof item['id'] !== 'string')) {
    return undefined;
  }
  return Object.fromEntries(items.map((item) => [`[${String(item['id'])}]`, item]));
};

/** What a value opens up into: an object's fields, a list's items by id, or none for a leaf. */
const openedOf = (value: unknown): Item | undefined => {
  if (!isItem(value)) return keyed(value);
  return Object.keys(value).length === 0 ? undefined : value;
};

const joinedPath = (path: string, key: string) =>
  key.startsWith('[') || path === '' ? `${path}${key}` : `${path}.${key}`;

/** Every leaf of a value by its path: objects and lists of items open up, other lists are leaves. */
const leavesOf = (value: unknown, path: string, leaves: Map<string, string>) => {
  const opened = openedOf(value);
  if (opened === undefined) return leaves.set(path, JSON.stringify(value));
  for (const [key, child] of Object.entries(opened)) leavesOf(child, joinedPath(path, key), leaves);
  return leaves;
};

/** A value without its stamps at any depth: an Incarnon evolution's is no news either (ABA-491). */
const unstamped = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(unstamped);
  if (!isItem(value)) return value;
  const kept = Object.entries(value).filter(([key]) => !STAMPED.has(key));
  return Object.fromEntries(kept.map(([key, child]) => [key, unstamped(child)]));
};

const ABSENT = '(none)';

/** The fields of an item that changed, in the order of its paths. */
export const fieldChanges = (before: Item, after: Item): FieldChange[] => {
  const old = leavesOf(unstamped(before), '', new Map());
  const now = leavesOf(unstamped(after), '', new Map());
  const paths = [...new Set([...old.keys(), ...now.keys()])].sort();
  return paths
    .map((path) => ({ path, before: old.get(path) ?? ABSENT, after: now.get(path) ?? ABSENT }))
    .filter(({ before: was, after: is }) => was !== is);
};

const plain = ({ kind, id, name }: Entry): Entry => ({ kind, id, name });

/** What an update added, removed and changed in the library, item by item (ABA-47). */
export const libraryDiff = (
  before: readonly LibraryFile[],
  after: readonly LibraryFile[],
): LibraryDiff => {
  const [old, now] = [entriesOf(before), entriesOf(after)];
  const changed = [...now].flatMap(([key, entry]) => {
    const was = old.get(key);
    const fields = was === undefined ? [] : fieldChanges(was.item, entry.item);
    return fields.length === 0 ? [] : [{ ...plain(entry), fields }];
  });
  return {
    added: [...now].filter(([key]) => !old.has(key)).map(([, entry]) => plain(entry)),
    removed: [...old].filter(([key]) => !now.has(key)).map(([, entry]) => plain(entry)),
    changed,
  };
};
