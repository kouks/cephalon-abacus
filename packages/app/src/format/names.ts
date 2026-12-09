import type { Library } from '@abacus/data/load/library';

import type { NameOf } from './warnings';

/** An id in words, where the library has no name for it: "neutral-dummy" is "Neutral dummy". */
export const wordsOf = (id: string) =>
  `${id[0]?.toUpperCase() ?? ''}${id.slice(1).replaceAll('-', ' ')}`;

/** A status's or module's name from the library, or the id in words: "slash" is "Slash". */
export const namesIn =
  (library: Library): NameOf =>
  (id) =>
    library.statuses.get(id)?.name ?? library.modules.get(id)?.name ?? wordsOf(id);
