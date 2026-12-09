import { SCHEMA_VERSION } from '@/schema/envelope';
import { USER_PREFIX } from '@/schema/primitives';

import type { Library } from './library';
import { USER_FOLDER } from './places';
import type { LibraryFile } from './readItems';

type Item = { readonly id: string; readonly source: string; readonly gameVersion: string };

/** A copy of a library item for a user to change: the same item, under a "user:" id (ABA-169). */
export const cloneAsUser = <Cloned extends Item>(item: Cloned): Cloned =>
  item.id.startsWith(USER_PREFIX) ? item : { ...item, id: `${USER_PREFIX}${item.id}` };

/** Each collection's folder. Every module goes in mods/: the loader reads them all alike. */
const FOLDERS = [
  ['weapons', 'weapons'],
  ['modules', 'mods'],
  ['enemies', 'enemies'],
  ['stances', 'stances'],
  ['sets', 'sets'],
] as const;

const fileOf = (folder: string, items: ReadonlyMap<string, Item>): readonly LibraryFile[] => {
  const own = [...items.values()].filter(({ id }) => id.startsWith(USER_PREFIX));
  const [first] = own;
  if (first === undefined) return [];
  const { gameVersion, source } = first;
  const envelope = { schemaVersion: SCHEMA_VERSION, gameVersion, source, items: own };
  return [{ path: `${USER_FOLDER}/${folder}/${folder}.json`, text: JSON.stringify(envelope) }];
};

/** A library's user items, a file a folder: the export, which `loadLibrary` takes back. */
export const userFilesOf = (library: Library): readonly LibraryFile[] =>
  FOLDERS.flatMap(([collection, folder]) => fileOf(folder, library[collection]));
