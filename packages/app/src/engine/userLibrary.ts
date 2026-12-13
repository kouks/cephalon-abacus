import { formatError } from '@abacus/data/load/libraryError';
import { loadLibrary } from '@abacus/data/load/loadLibrary';
import type { LibraryFile } from '@abacus/data/load/readItems';

import type { UserReply } from './protocol';

/** The library with the user's files (ABA-351), or `loadLibrary`'s errors, each in words. */
export const userLibraryOf = (
  libraryFiles: readonly LibraryFile[],
  userFiles: readonly LibraryFile[],
): UserReply => {
  const loaded = loadLibrary([...libraryFiles, ...userFiles]);
  return loaded.ok
    ? { status: 'loaded', library: loaded.library }
    : { status: 'invalid', errors: loaded.errors.map(formatError) };
};
