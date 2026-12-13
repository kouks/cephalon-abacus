/**
 * A user's items (ABA-351): their library files (`user/…`, ABA-169), as the browser keeps them and
 * as a file exports and imports them. Both are one JSON object, each file's envelope by its path,
 * so an export reads and edits as the library's files do.
 */
import type { LibraryFile } from '@abacus/data/load/readItems';

/** Where the browser keeps them, by version: a new shape gets a new key. */
export const USER_KEY = 'abacus.user.v1';

/** The folder every user file is in. */
const USER_FOLDER = 'user/';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Each file's envelope by its path: what is kept, and exported. */
export const exportOf = (files: readonly LibraryFile[]): string =>
  JSON.stringify(
    Object.fromEntries(files.map(({ path, text }) => [path, JSON.parse(text) as unknown])),
    null,
    2,
  );

/** The files an export holds, or why it holds none. */
export const filesIn = (text: string): readonly LibraryFile[] | string => {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (error) {
    return `Not JSON: ${error instanceof Error ? error.message : String(error)}`;
  }
  if (!isRecord(value)) return 'Not an export of items: it is no object of files';
  const stray = Object.keys(value).find((path) => !path.startsWith(USER_FOLDER));
  if (stray !== undefined) return `Not an export of items: ${stray} isn't under ${USER_FOLDER}`;
  return Object.entries(value).map(([path, envelope]) => ({
    path,
    text: JSON.stringify(envelope),
  }));
};

/** The files the browser kept, or none where it kept none it can read. */
export const loadUserFiles = (
  storage: Pick<Storage, 'getItem'> | undefined,
): readonly LibraryFile[] => {
  const files = filesIn(storage?.getItem(USER_KEY) ?? '{}');
  return typeof files === 'string' ? [] : files;
};

/** Keeps the files; where the browser can't (it is full, or private), they last the visit. */
export const saveUserFiles = (
  storage: Pick<Storage, 'setItem'> | undefined,
  files: readonly LibraryFile[],
) => {
  try {
    storage?.setItem(USER_KEY, exportOf(files));
  } catch {
    // Nothing to do: the Worker has them until the page closes.
  }
};

type Envelope = Record<string, unknown> & { readonly items: readonly unknown[] };

const envelopeOf = (text: string): Envelope | undefined => {
  const value: unknown = JSON.parse(text);
  return isRecord(value) && Array.isArray(value['items'])
    ? { ...value, items: value['items'] }
    : undefined;
};

const idOf = (item: unknown) => (isRecord(item) ? item['id'] : undefined);

/** A file's items with another's of the same path, each of the other's replacing one of its id. */
const joined = (kept: LibraryFile, added: LibraryFile): LibraryFile => {
  const before = envelopeOf(kept.text);
  const after = envelopeOf(added.text);
  // loadLibrary says what is wrong with a file that isn't an envelope.
  if (before === undefined || after === undefined) return added;
  const ids = new Set(after.items.map(idOf));
  const items = [...before.items.filter((item) => !ids.has(idOf(item))), ...after.items];
  return { path: added.path, text: JSON.stringify({ ...after, items }) };
};

/** The kept files with an import's: its items added, each replacing a kept item of its id. */
export const mergedFiles = (
  kept: readonly LibraryFile[],
  imported: readonly LibraryFile[],
): readonly LibraryFile[] => {
  const byPath = new Map(kept.map((file) => [file.path, file]));
  for (const file of imported) {
    const before = byPath.get(file.path);
    byPath.set(file.path, before === undefined ? file : joined(before, file));
  }
  return [...byPath.values()];
};
