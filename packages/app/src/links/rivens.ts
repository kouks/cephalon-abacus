import { array, number, record, string, tuple, type output } from 'zod';

import { rivenKindOf } from '@abacus/data/riven/rivenReading';
import { RIVEN_STAT_IDS } from '@abacus/data/riven/rivenStats';
import type { Library } from '@abacus/data/load/library';
import type { LibraryFile } from '@abacus/data/load/readItems';
import { type Module, moduleSchema, polaritySchema } from '@abacus/data/schema/module';

import { weaponOfRiven } from '@/mods/keptRivens';
import {
  draftReadingOf,
  fieldValueOf,
  rivenOfDraft,
  shownOf,
  type StatDraft,
  statsOf,
} from '@/mods/rivenDraft';
import { draftOfKept } from '@/mods/rivenText';
import { itemsIn, itemsWhere } from '@/user/userFiles';

/** A riven as a packed link has it: its weapon, its polarity, and its stats as its card shows them. */
const rivenSchema = tuple([string(), polaritySchema.nullable(), record(string(), number())]);
export const rivensSchema = array(rivenSchema);

type PackedRiven = output<typeof rivenSchema>;

/** The riven its weapon, polarity and stats make, as its form makes one; none where they make none. */
export const rivenFrom = (
  [weaponId, polarity, stats]: PackedRiven,
  library: Library,
): Module | undefined => {
  const weapon = library.weapons.get(weaponId);
  if (weapon === undefined) return undefined;
  const positives = Object.entries(stats).flatMap(([key, shown]): readonly StatDraft[] => {
    const stat = RIVEN_STAT_IDS.find((each) => each === key);
    return stat === undefined ? [] : [{ stat, value: fieldValueOf(stat, shown) }];
  });
  const draft = { positives, ...(polarity !== null && { polarity }) };
  const made = rivenOfDraft(draft, weapon, draftReadingOf(draft, weapon, library.rivens));
  return made.ok ? made.module : undefined;
};

/** Shown to two decimals at most, without the noise a percentage as a fraction adds. */
const rounded = (shown: number) => Number(shown.toFixed(2));

/** The riven an item is, if its stats as its card shows them make the very same one again. */
const packedOf = (item: unknown, library: Library) => {
  const riven = moduleSchema.safeParse(item).data;
  if (riven?.kind !== 'riven') return undefined;
  const weapon = weaponOfRiven(library.weapons.values(), riven);
  if (weapon === undefined) return undefined;
  const side = { kind: rivenKindOf(weapon), traits: library.rivens };
  const stats = statsOf(draftOfKept(riven, side)).flatMap(({ stat, value }) =>
    stat === undefined || value === undefined
      ? []
      : [[stat, rounded(shownOf(stat, value))] as const],
  );
  const packed: PackedRiven = [weapon.id, riven.polarity ?? null, Object.fromEntries(stats)];
  const again = rivenFrom(packed, library);
  if (again?.id !== riven.id || again.name !== riven.name) return undefined;
  return { packed, riven };
};

/** The rivens of the user's files that their stats make again, and the files without them. */
export const rivensApart = (files: readonly LibraryFile[], library: Library) => {
  const rivens = itemsIn(files).flatMap((item) => packedOf(item, library) ?? []);
  const ids = new Set<unknown>(rivens.map(({ riven }) => riven.id));
  return { rivens, rest: itemsWhere(files, (id) => !ids.has(id)) };
};
