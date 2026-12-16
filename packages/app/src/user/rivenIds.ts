import type { LibraryFile } from '@abacus/data/load/readItems';
import { rivenIdOf } from '@abacus/data/riven/rivenId';
import { moduleSchema } from '@abacus/data/schema/module';

import { idOf, itemsIn, itemsWhere, loadUserFiles, renamedIn, saveUserFiles } from './userFiles';

type Kept = Pick<Storage, 'getItem' | 'setItem'> | undefined;

/** The id a riven's stats make (ABA-509), for an item that is a riven. */
export const rivenIdIn = (item: unknown) => {
  const parsed = moduleSchema.safeParse(item);
  return parsed.success && parsed.data.kind === 'riven' ? rivenIdOf(parsed.data) : undefined;
};

/** The first item of each id: two rivens kept apart that are alike become one. */
const firstOfEach = (files: readonly LibraryFile[]) => {
  const seen = new Set<unknown>();
  return itemsWhere(files, (id) => {
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
};

/**
 * The files with each riven under the id its stats make, rather than its name's, as one kept or
 * shared before ABA-509 has; and the ids that changed, for what names them to follow.
 */
export const withRivenIds = (files: readonly LibraryFile[]) => {
  const renamed = new Map<string, string>();
  for (const item of itemsIn(files)) {
    const [id, to] = [idOf(item), rivenIdIn(item)];
    if (typeof id === 'string' && to !== undefined && to !== id) renamed.set(id, to);
  }
  if (renamed.size === 0) return { files, renamed };
  const texts = files.map(({ path, text }) => ({ path, text: renamedIn(text, renamed) }));
  return { files: firstOfEach(texts), renamed };
};

/**
 * The rivens the browser keeps under the ids their stats make, and what else it keeps (the builds,
 * by `keys`) naming them by those: once, as the app starts, before anything reads them.
 */
export const keepRivenIds = (storage: Kept, keys: readonly string[]) => {
  const { files, renamed } = withRivenIds(loadUserFiles(storage));
  if (renamed.size === 0) return;
  saveUserFiles(storage, files);
  for (const key of keys) {
    const text = storage?.getItem(key);
    try {
      if (text !== null && text !== undefined) storage?.setItem(key, renamedIn(text, renamed));
    } catch {
      // Nothing to do: a build naming an old id loses its riven, as one the library lacks does.
    }
  }
};
