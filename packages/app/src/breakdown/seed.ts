import type { DotTrace, HitTrace } from '@abacus/engine';

import { formatFlat, formatMultiplier, formatPartial } from '@/format/numbers';
import type { NameOf } from '@/format/warnings';

import type { ChainRow } from './chain';
import { describeEffect } from './factors';

/** What put the proc on an extra hit, and the faction it counts again. */
const againFrom = ({ hooks = [], factors }: HitTrace, nameOf: NameOf) => {
  const by = hooks.filter(({ fields }) => fields.includes('procs')).map(({ id }) => nameOf(id));
  const faction = factors
    .filter(({ name }) => name === 'faction')
    .flatMap(({ effects }) => effects.map(describeEffect));
  return [`${by.length > 0 ? by.join(', ') : 'A hook'} put the proc on an extra hit`, ...faction];
};

/** "+1", added to the seed; where status damage multiplies the seed, the 1 is added after it. */
const plusFrom = (plus: number) =>
  Math.abs(plus - 1) < 1e-9
    ? 'Every tick adds 1 to its seed'
    : 'Every tick adds 1 after status damage, this before it';

/**
 * A tick's seed as rows: the hit's, the faction it counts again where an extra hit inflicted it
 * (T-110), and the 1 every tick adds (BIBLE §8). The trace's seed factor is all of them: `seed`.
 */
export const seedRows = (
  { dot, hit }: { readonly dot: DotTrace; readonly hit: HitTrace },
  seed: number,
  nameOf: NameOf,
): readonly ChainRow[] => {
  const again = dot.extraFaction;
  const plus = seed - dot.seed;
  const own = { value: formatPartial(dot.seed / (again ?? 1)) };
  const factionAgain = again !== undefined && {
    name: 'Faction again, extra hit',
    from: againFrom(hit, nameOf),
    cells: [{ value: formatMultiplier(again), sofar: formatPartial(dot.seed) }],
  };
  const plusOne = plus > 1e-9 && {
    name: 'Plus 1',
    from: [plusFrom(plus)],
    cells: [{ value: formatFlat(plus), sofar: formatPartial(seed) }],
  };
  return [
    { name: 'Seed', from: ['The hit’s seed'], cells: [own] },
    ...(factionAgain === false ? [] : [factionAgain]),
    ...(plusOne === false ? [] : [plusOne]),
  ];
};
