import { USER_PREFIX } from '@/schema/primitives';

import type { LibraryError } from './libraryError';
import { errorAt } from './libraryError';
import { isUserFile } from './places';
import type { Items } from './readItems';

/** A user's item, under user/, has a "user:" id, and only it does (ABA-169). */
export const checkOrigins = (
  found: readonly Items<{ readonly id: string }>[],
): readonly LibraryError[] =>
  found.flatMap(({ items }) =>
    items.flatMap(({ item: { id }, file, index }) => {
      const isUser = isUserFile(file);
      if (isUser === id.startsWith(USER_PREFIX)) return [];
      const message = isUser
        ? `A user's item needs a "${USER_PREFIX}" id, e.g. "${USER_PREFIX}${id}"`
        : `Only a user's items, under user/, have "${USER_PREFIX}" ids`;
      return [errorAt(file, ['items', index, 'id'], message)];
    }),
  );
