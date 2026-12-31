import type { DamageType } from '@abacus/data/schema/damageType';

import type { BuiltAttack } from '@/build/buildAttack';
import type { Factor } from '@/trace/hitTrace';

import { hitCapped } from './adaptation';
import { attenuated } from './attenuation';
import { type TierChance, tierMultiplier } from './crit/critTiers';
import type { Defence } from './defence';
import { instanceCapped } from './instanceCap';
import { leastFactors, tierTypes, type TypeDamage } from './leastDamage';

/** A type's damage: the product of the factors for it, and of those for every type. */
export const damageOf = (type: DamageType, factors: readonly Factor[]) =>
  factors
    .filter((entry) => entry.type === undefined || entry.type === type)
    .reduce((product, { value }) => product * value, 1);

const sum = (values: Iterable<number>) => [...values].reduce((total, value) => total + value, 0);

/** The factors of a hit that its crit tiers share, and its crit multiplier. */
type Shared = {
  readonly types: readonly TypeDamage[];
  readonly multiplier: number;
  /** The factors after the least of 1: damage reduction and the shield gate. */
  readonly after: readonly Factor[];
};

/** Each tier's damage by type, and in all, before a boss's or a Sentient's caps. */
export const tierDamage = ({ types, multiplier, after }: Shared, tiers: readonly TierChance[]) =>
  tiers.map((share) => {
    const byType = new Map(
      [...tierTypes(types, share, multiplier)].map(([type, damage]) => [
        type,
        damage * damageOf(type, after),
      ]),
    );
    return { ...share, total: sum(byType.values()), perType: byType };
  });

type Tier = ReturnType<typeof tierDamage>[number];

/**
 * A boss's cap on the trigger, then a Sentient's on its health, then the most any instance deals, each
 * tier on its own (BIBLE §10).
 */
export const capsOf = (
  built: BuiltAttack,
  defence: Defence | undefined,
  tiers: readonly Tier[],
) => {
  const attenuation = attenuated(built, defence?.attenuation, tiers);
  const health = defence?.left.health ?? Number.POSITIVE_INFINITY;
  const where = { ...defence, layer: defence?.layer ?? 'health', health } as const;
  const most = hitCapped(attenuation.tiers, where);
  const { tiers: left, factors } = instanceCapped(most.tiers, built.assumptions);
  return { tiers: left, factors: [...attenuation.factors, ...most.factors, ...factors] };
};

const CAPS: ReadonlySet<Factor['name']> = new Set(['attenuation', 'hitCap', 'instanceCap']);

/** Each type before crits, and whether armor reduced it, from the factors before the least of 1. */
export const typesOf = (
  types: readonly DamageType[],
  chain: readonly Factor[],
): readonly TypeDamage[] => {
  const withoutCrit = chain.filter(({ name }) => name !== 'crit' && name !== 'attrition');
  return types.map((type) => ({
    type,
    white: damageOf(type, withoutCrit),
    isArmored: chain.some(
      (entry) => entry.name === 'armor' && entry.type === type && entry.value < 1,
    ),
  }));
};

/** A tier's damage after its caps, and its crit multiplier. */
type Drawn = TierChance & { readonly total: number; readonly multiplier: number };

/**
 * A hit's factors as one of its crit tiers alone, as a drawn hit is (BIBLE §7, §15), from the mean's:
 * the tier's crit and Attrition's boost, its least of 1, and what its caps left of it, so each type's
 * damage is still their product. The factors are the chain, the least of 1, those after it, the caps.
 */
export const tierFactors = (factors: readonly Factor[], tier: Drawn): readonly Factor[] => {
  const start = factors.findIndex(({ name }) => name === 'least');
  if (start < 0) return factors;
  const chain = factors.slice(0, start).map((entry) => {
    if (entry.name === 'crit')
      return { ...entry, value: tierMultiplier(tier.tier, tier.multiplier) };
    if (entry.name === 'attrition') return { ...entry, value: tier.boost ?? 1 };
    return entry;
  });
  const rest = factors.slice(start).filter(({ name }) => name !== 'least');
  const after = rest.filter(({ name }) => !CAPS.has(name));
  const caps = rest.filter(({ name }) => CAPS.has(name));
  const types = typesOf(
    factors.flatMap(({ name, type }) => (name === 'least' && type !== undefined ? [type] : [])),
    chain,
  );
  const one = { ...tier, chance: 1 };
  const least = leastFactors(types, { tiers: [one], multiplier: tier.multiplier });
  const uncapped = tierDamage({ types, multiplier: tier.multiplier, after }, [one])[0]?.total ?? 0;
  // shortcut: several caps on one hit (a Sentient boss) put the tier's whole cap on the last; split them if one comes.
  const capped = caps.map((cap, index) => ({
    ...cap,
    value: index < caps.length - 1 || uncapped === 0 ? 1 : tier.total / uncapped,
  }));
  return [...chain, ...least, ...after, ...capped];
};
