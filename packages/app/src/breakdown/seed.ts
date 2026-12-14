import type { DotTrace, Factor, HitTrace } from '@abacus/engine';

import { formatDamage, formatFlat, formatMultiplier, formatPartial } from '@/format/numbers';
import type { NameOf } from '@/format/warnings';

import type { ChainRow } from './chain';
import { describeEffect, factorWords, nameOfFactor } from './factors';

/** A factor the seed kept: "faction 1.55x", or a final multiplier by its module, "Melee Careen 2.5x". */
const keptWords = (factor: Factor) => {
  const name = factor.name.startsWith('final.')
    ? nameOfFactor([factor])
    : factorWords(factor.name).toLowerCase();
  return `${name} ${formatMultiplier(factor.value)}`;
};

/**
 * What the hit's seed is made of (ABA-340): "The hit’s base damage, 61, with its faction 1.55x", the
 * crit tier's multiplier, and the procs its stack sums.
 */
const madeFrom = ({ tier, made }: DotTrace): readonly string[] => {
  const base = made.kept.find(({ name }) => name === 'base')?.value ?? 0;
  const rest = made.kept.filter(({ name, value }) => name !== 'base' && value !== 1);
  const others = rest.length === 0 ? '' : `, with its ${rest.map(keptWords).join(', ')}`;
  return [
    `The hit’s base damage, ${formatDamage(base)}${others}`,
    ...(made.tier === 1 ? [] : [`Crit tier ${String(tier)}, ${formatMultiplier(made.tier)}`]),
    ...(made.procs === 1 ? [] : [`${String(made.procs)} procs as one stack, their seeds summed`]),
  ];
};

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
    { name: 'Seed', from: madeFrom(dot), cells: [own] },
    ...(factionAgain === false ? [] : [factionAgain]),
    ...(plusOne === false ? [] : [plusOne]),
  ];
};
