import type { Library } from '@abacus/data/load/library';

import type { NameOf } from './warnings';

/** An id in words, where the library has no name for it: "neutral-dummy" is "Neutral dummy". */
export const wordsOf = (id: string) =>
  `${id[0]?.toUpperCase() ?? ''}${id.slice(1).replaceAll('-', ' ')}`;

/** Each hook by what names it: a module's by the module, a weapon's own in words ("Kohm spool"). */
const hooksIn = (library: Library) =>
  new Map([
    ...[...library.weapons.values()].flatMap(({ perkHooks = [] }) =>
      perkHooks.map((id) => [id, wordsOf(id.split('.').slice(1).join(' '))] as const),
    ),
    ...[...library.modules.values()].flatMap(({ name, hooks = [] }) =>
      hooks.map((id) => [id, name] as const),
    ),
  ]);

/** A status's, module's or hook's name from the library, or the id in words: "slash" is "Slash". */
export const namesIn = (library: Library): NameOf => {
  const hooks = hooksIn(library);
  return (id) =>
    library.statuses.get(id)?.name ?? library.modules.get(id)?.name ?? hooks.get(id) ?? wordsOf(id);
};
