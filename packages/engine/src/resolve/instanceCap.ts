import type { DamageType } from '@abacus/data/schema/damageType';

import type { Assumptions } from '@/assumptions';
import type { Factor } from '@/trace/hitTrace';

import type { TierChance } from './crit/critTiers';
import { factor } from './factors/factor';

/** The most one damage instance deals: what a signed 32-bit integer holds (BIBLE §10, ABA-665). */
export const MOST = 2 ** 31 - 1;

type Tier = TierChance & {
  readonly total: number;
  readonly perType: ReadonlyMap<DamageType, number>;
};

type Capping = Pick<Assumptions, 'instancesCapped'>;

const expected = (tiers: readonly Tier[]) =>
  tiers.reduce((sum, { chance, total }) => sum + chance * total, 0);

/** Each crit tier at most a cap, and the share that leaves of the expected hit. */
export const cappedAt = <T extends Tier>(tiers: readonly T[], cap: number) => {
  const left = tiers.map((tier) => {
    const share = tier.total > cap ? cap / tier.total : 1;
    const perType = new Map([...tier.perType].map(([type, damage]) => [type, damage * share]));
    return { ...tier, total: tier.total * share, perType };
  });
  const before = expected(tiers);
  return { tiers: left, share: before === 0 ? 1 : expected(left) / before };
};

/** Each crit tier of a hit at most the most, and the factor, where it cuts one. */
export const instanceCapped = <T extends Tier>(
  tiers: readonly T[],
  assumptions: Capping,
): { readonly tiers: readonly T[]; readonly factors: readonly Factor[] } => {
  if (!tiers.some(({ total }) => total > MOST) || !assumptions.instancesCapped)
    return { tiers, factors: [] };
  const { tiers: left, share } = cappedAt(tiers, MOST);
  return { tiers: left, factors: [factor('instanceCap', share)] };
};

/** A tick's factor, where the most cuts it: a tick is an instance of its own. */
export const tickInstanceCap = (damage: number, assumptions: Capping): readonly Factor[] =>
  damage > MOST && assumptions.instancesCapped ? [factor('instanceCap', MOST / damage)] : [];

type Tick = { readonly factors: readonly Factor[]; readonly damage: number };

/**
 * One tick of those a proc lands, `together` of them as one instance (Harmony's heavy attack, ABA-660).
 * shortcut: in closed form each proc is an instance of its own, where a fight lands all of a heavy
 * attack's procs as one, so past the cap it can say more than a fight does; cap them together if its
 * DoT is ever read apart from a fight's.
 */
export const tickCapped = (
  { factors, damage }: Tick,
  together: number,
  assumptions: Capping,
): Tick => {
  const cap = tickInstanceCap(damage * together, assumptions);
  return {
    factors: [...factors, ...cap],
    damage: cap.reduce((left, { value }) => left * value, damage),
  };
};
