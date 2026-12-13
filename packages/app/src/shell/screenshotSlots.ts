import type { Module } from '@abacus/data/schema/module';

import type { SlotId } from '@/mods/slots';
import type { Found } from '@/ocr/namesIn';

export const MOD_SLOTS = 8;

/** Top to bottom, a name in a row while it is within two lines of the row's first; each left to right. */
const inRows = (found: readonly Found<Module>[]) => {
  const rows: Found<Module>[][] = [];
  for (const each of [...found].sort((a, b) => a.y - b.y)) {
    const row = rows.at(-1);
    const first = row?.[0];
    if (row !== undefined && first !== undefined && each.y - first.y <= first.height * 2)
      row.push(each);
    else rows.push([each]);
  }
  return rows.flatMap((row) => row.sort((a, b) => a.x - b.x));
};

const furthestRight = (found: readonly Found<Module>[]) =>
  found.reduce<Found<Module> | undefined>(
    (best, each) => (best === undefined || each.x > best.x ? each : best),
    undefined,
  );

/**
 * The exilus: the exilus mod in the arcane's column, as the arsenal lays them out, under it; with
 * no arcane read, a ninth mod's, the one furthest right.
 */
const exilusOf = (mods: readonly Found<Module>[], arcane: Found<Module> | undefined) => {
  const can = mods.filter(({ item }) => item.exilus === true);
  if (arcane !== undefined)
    return can.find(({ x, y }) => y > arcane.y && Math.abs(x - arcane.x) <= arcane.height * 4);
  return mods.length > MOD_SLOTS ? furthestRight(can) : undefined;
};

export type Slotted = Found<Module> & { readonly slot: SlotId };

/**
 * The mods read in their slots, by where they are in the screenshot (ABA-109): the arcane in its
 * slot, the exilus mod under it in the exilus, and the rest row by row in the 8, a mod once.
 */
export const slotted = (found: readonly Found<Module>[]): readonly Slotted[] => {
  const arcane = found.find(({ item }) => item.kind === 'arcane');
  const mods = found.filter(({ item }) => item.kind !== 'arcane');
  const exilus = exilusOf(mods, arcane);
  const rest = inRows(mods.filter((each) => each !== exilus))
    .filter(({ item }, at, all) => all.findIndex((other) => other.item.id === item.id) === at)
    .slice(0, MOD_SLOTS);
  return [
    ...rest.map((read, slot) => ({ ...read, slot })),
    ...(exilus === undefined ? [] : [{ ...exilus, slot: 'exilus' as const }]),
    ...(arcane === undefined ? [] : [{ ...arcane, slot: 'arcane' as const }]),
  ];
};
