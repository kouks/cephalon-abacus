import type { Library } from '@abacus/data/load/library';
import { fnv1a } from '@abacus/data/riven/rivenId';
import type { Module } from '@abacus/data/schema/module';
import { USER_PREFIX } from '@abacus/data/schema/primitives';

/** An id's bits in a packed link: enough that no two of the library's ids share a code (ids.test.ts). */
export const ID_BITS = 23;

/** What an id the library no longer has reads as: its code can't name it. */
export const UNKNOWN_ID = 'unknown-item';

/** An id as a number that depends on it alone, so the library can grow without breaking a link. */
export const codeOf = (id: string) => fnv1a(id) % 2 ** ID_BITS;

/** Every id of the library a build can name: its weapons, their evolutions, and the rest. */
export const libraryIds = ({ weapons, modules, enemies, stances }: Library) => {
  const evolutions = [...weapons.values()].flatMap(({ incarnon }) =>
    (incarnon?.evolutions ?? []).flatMap(({ choices }) => choices.map(({ id }) => id)),
  );
  const items = [weapons, modules, enemies, stances].flatMap((each) => [...each.keys()]);
  // The player's own are no one else's: a link carries them, or a riven's stats.
  return [...items, ...evolutions].filter((id) => !id.startsWith(USER_PREFIX));
};

/**
 * The ids a packed link writes as numbers, both ways: the library's by their codes, and the link's
 * own rivens by their places from 0, codes no id of the library has.
 */
export const idsOf = (library: Library, rivens: readonly (Module | undefined)[] = []) => {
  const coded = libraryIds(library).map((id) => [codeOf(id), id] as const);
  const own = rivens.flatMap((riven, at) => (riven === undefined ? [] : [[at, riven.id] as const]));
  const byCode = new Map([...coded, ...own]);
  const codes = new Map([...byCode].map(([code, id]) => [id, code]));
  const ranks = new Map(rivens.map((riven) => [riven?.id, riven?.rank?.max]));
  return {
    codeOf: (id: string) => codes.get(id),
    idAt: (code: number) => byCode.get(code) ?? UNKNOWN_ID,
    maxRankOf: (id: string) => ranks.get(id) ?? library.modules.get(id)?.rank?.max ?? 0,
  };
};

export type Ids = ReturnType<typeof idsOf>;
