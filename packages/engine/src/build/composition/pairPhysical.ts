import type { Library } from '@abacus/data/load/library';
import type { DamageType } from '@abacus/data/schema/damageType';

import { placeElements } from '@/build/elements/placeElements';
import type { ElementSource } from '@/build/elements/types';
import type { StepPart } from '@/build/steps';
import type { Contribution } from '@/build/types';

/** One damage type's share of base damage, and the bonuses behind it. */
export type Share = {
  readonly type: DamageType;
  readonly ratio: number;
  readonly effects: readonly Contribution[];
  /** What its ratio is made of: its own share and each bonus, as the type's steps list them. */
  readonly parts: readonly StepPart[];
};

type DamageTypes = Library['damageTypes'];

type Pair = { readonly own: Share; readonly partner: Share; readonly type: DamageType };

/** The type a physical type and another make together: Impact and Tau make Bind. */
const combinedOf = (physical: DamageType, other: DamageType, types: DamageTypes) =>
  [...types.values()].find(({ group, combinesFrom }) => {
    const pair: readonly DamageType[] = combinesFrom ?? [];
    return (
      group === 'combined' &&
      physical !== other &&
      [physical, other].every((type) => pair.includes(type))
    );
  })?.id;

/** The share a physical type pairs with, and what they make. None if the attack lacks either. */
const pairOf = (physical: DamageType, shares: readonly Share[], types: DamageTypes) => {
  const own = shares.find(({ type, ratio }) => type === physical && ratio > 0);
  if (own === undefined) return undefined;
  for (const partner of shares) {
    const type = combinedOf(physical, partner.type, types);
    if (type !== undefined && partner.ratio > 0) return { own, partner, type };
  }
  return undefined;
};

/**
 * Tau pairs with the first physical type a bonus changes, in mod order, that the attack deals: the
 * two become one type of their sum, Bind of Impact (BIBLE §6). A physical type no bonus changes
 * stays apart, so a weapon's own Impact makes no Bind.
 */
export const pairPhysical = (
  shares: readonly Share[],
  modded: readonly ElementSource[],
  types: DamageTypes,
): readonly Share[] => {
  const pair = placeElements(modded)
    .map(({ element }): Pair | undefined => pairOf(element, shares, types))
    .find((found) => found !== undefined);
  if (pair === undefined) return shares;
  const { own, partner, type } = pair;
  const ratio = own.ratio + partner.ratio;
  const effects = [...own.effects, ...partner.effects];
  const combined = { type, ratio, effects, parts: [...own.parts, ...partner.parts] };
  return [...shares.filter((share) => share !== own && share !== partner), combined];
};
