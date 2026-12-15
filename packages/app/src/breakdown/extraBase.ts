import type { Factor, HitTrace } from '@abacus/engine';

import { formatDamage, formatMultiplier, formatShare } from '@/format/numbers';

import { nameOfFactor } from './factors';

type ExtraBase = NonNullable<HitTrace['extraBase']>;
type By = HitTrace['extraOf'];

const productOf = (factors: readonly Factor[]) =>
  factors.reduce((product, { value }) => product * value, 1);

/** The hit's types summed, each the product of its factors: its split, the mods' elements in it. */
const typesOf = (typed: readonly Factor[]) =>
  [...new Set(typed.map(({ type }) => type))].reduce(
    (sum, type) => sum + productOf(typed.filter((factor) => factor.type === type)),
    0,
  );

/** The hit's factors that make the base: its base damage, its types summed, and the rest not at 1x. */
const keptFrom = (kept: readonly Factor[]) => {
  const typed = kept.filter(({ type }) => type !== undefined);
  const base = kept.find(({ name, type }) => name === 'base' && type === undefined);
  const rest = kept.filter(
    ({ name, type, value }) => name !== 'base' && type === undefined && Math.abs(value - 1) > 1e-9,
  );
  return [
    ...(base === undefined ? [] : [`The hit’s base damage, ${formatDamage(base.value)}`]),
    ...(typed.length === 0 ? [] : [`Its damage types summed, ${formatMultiplier(typesOf(typed))}`]),
    ...rest.map((factor) => `${nameOfFactor([factor])} ${formatMultiplier(factor.value)}`),
  ];
};

/**
 * What an extra hit's base damage is made of (ABA-418): the hit's factors on the weapon's side, or
 * the module's flat damage, then the module's share: "Faction 1.55x", "Xata's Whisper 38%".
 */
export const extraBaseFrom = ({ kept, flat, share }: ExtraBase, by: By) => [
  ...(flat === undefined ? keptFrom(kept) : [`A flat ${formatDamage(flat)} damage`]),
  `${by?.name ?? 'Its module'} ${formatShare(share)}`,
];
