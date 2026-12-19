import type { DamageType } from '@abacus/data/schema/damageType';

import type { Fought } from '@/timeline/fight';
import { damageOf, STEP, stepCountOf, stepsOf, tickDamageOf } from '@/timeline/series';

/**
 * What each step of a fight dealt, by what dealt it (BIBLE §9, ABA-184): the hits, extra hits among
 * them, by crit tier and by damage type, each summing to the series' direct damage, and the ticks by
 * status, summing to its DoT.
 */
export type DamageSteps = {
  /** Seconds a step lasts. */
  readonly step: number;
  readonly tiers: readonly { readonly tier: number; readonly values: readonly number[] }[];
  readonly types: readonly { readonly type: DamageType; readonly values: readonly number[] }[];
  readonly ticks: readonly { readonly status: string; readonly values: readonly number[] }[];
};

type Landed<Key> = readonly (readonly [Key, number, number])[];

/** Each key's damage in each step, in the order the keys first came. */
const byKey = <Key>(landed: Landed<Key>, steps: number) => {
  const groups = new Map<Key, (readonly [number, number])[]>();
  for (const [key, at, damage] of landed) {
    const group = groups.get(key) ?? [];
    group.push([at, damage]);
    groups.set(key, group);
  }
  return [...groups].map(([key, group]) => ({ key, values: stepsOf(group, steps) }));
};

/** A hit's damage by crit tier: as much of it as each tier's chance and damage make. */
const tiersOf = ({ hits }: Fought): Landed<number> =>
  hits.flatMap((landed) => {
    const { at, hit } = landed;
    const weights = hit.tiers.map(({ chance, total }) => chance * total);
    const sum = weights.reduce((total, weight) => total + weight, 0);
    if (sum <= 0) return [];
    return hit.tiers.map(({ tier }, index) => {
      const share = (weights[index] ?? 0) / sum;
      return [tier, at, damageOf(landed) * share] as const;
    });
  });

/** What each step of the fight dealt, by crit tier, damage type and status. */
export const dealtOf = (fought: Fought, lasted: number): DamageSteps => {
  const steps = stepCountOf(lasted);
  const types = fought.hits.flatMap(({ at, amount, hit, kept = 1 }) =>
    [...hit.perType].map(([type, damage]) => [type, at, amount * damage * kept] as const),
  );
  const ticks = fought.ticks.map((tick) => [tick.status, tick.t, tickDamageOf(tick)] as const);
  return {
    step: STEP,
    tiers: byKey(tiersOf(fought), steps)
      .map(({ key, values }) => ({ tier: key, values }))
      .sort((one, other) => one.tier - other.tier),
    types: byKey(types, steps).map(({ key, values }) => ({ type: key, values })),
    ticks: byKey(ticks, steps).map(({ key, values }) => ({ status: key, values })),
  };
};
