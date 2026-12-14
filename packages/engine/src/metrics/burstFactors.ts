import { must } from '@abacus/data/assert';
import type { Attack } from '@abacus/data/schema/attack';

import type { AttackStats } from '@/build/stats/attackStats';
import type { Contribution } from '@/build/types';
import type { ExpectedShot } from '@/resolve/expectedShot';
import { effectsOf, factor } from '@/resolve/factors/factor';
import type { Factor } from '@/trace/hitTrace';

import type { AttackMetrics } from './attackMetrics';
import { sum, swingFactors, unique } from './burstChain';
import type { StanceCombo } from './stanceCombo';

/** A factor of the headline's burst DPS, and its share of the gain from base damage to it. */
export type BurstFactor = Factor & {
  /** log(value) ÷ log(burst DPS ÷ base damage), so the shares add up to 1. The base's is 0. */
  readonly share: number;
};

/** Each extra hit of the shots, and what it deals in a swing (BIBLE §13). */
const extrasOf = (shots: readonly ExpectedShot[]) =>
  shots.flatMap(({ pellets, hits }) =>
    hits.flatMap(({ share, extras }) =>
      extras.map(({ hit, count }) => ({
        source: must(hit.trace.extraOf, 'An extra hit names its module'),
        damage: pellets * share * count * hit.total,
      })),
    ),
  );

/** What the extra hits add to the hits that make them, each module's part as its bonus. */
const extraHitsOf = (shots: readonly ExpectedShot[], dealt: number): Factor => {
  // shortcut: hits that deal none make extra hits that deal none, so 1; give it a base if one doesn't.
  if (dealt === 0) return factor('extraHits', 1);
  const bySource = new Map<string, Contribution>();
  for (const { source, damage } of extrasOf(shots)) {
    const value = (bySource.get(source.id)?.value ?? 0) + damage / dealt;
    bySource.set(source.id, { source, bucket: 'extraHits', op: 'STACKING_MULTIPLY', value });
  }
  const effects = [...bySource.values()];
  return factor('extraHits', 1 + sum(effects.map(({ value }) => value)), effects);
};

/** The stats `attackRates` reads for the rate: a charge's time, a burst's delay, a bow's reload. */
const rateStatsOf = ({ trigger, afterCharge }: Attack, stats: AttackStats) => {
  if (trigger === 'burst') return [stats.fireRate, stats.burstDelay];
  if (trigger !== 'charge') return [stats.fireRate];
  const after = { none: undefined, fireDelay: stats.fireRate, reload: stats.reloadTime };
  return [stats.chargeTime, after[afterCharge ?? 'reload']];
};

/** Each factor's share of the gain from the first: log(its value) ÷ log(the gain), else 0. */
export const withShares = (factors: readonly Factor[]): readonly BurstFactor[] => {
  const gain = sum(factors.slice(1).map(({ value }) => Math.log(value)));
  return factors.map((each, index) => {
    const share = index === 0 ? 0 : Math.log(each.value) / gain;
    return { ...each, share: Number.isFinite(share) ? share : 0 };
  });
};

type Rated = {
  readonly shots: readonly ExpectedShot[];
  readonly swings: number;
  /** Swings a second. */
  readonly rate: number;
};

/** A swing's own hits, the extra hits they make, then the rate, which `attackRates` makes. */
const chainOf = ({ shots, swings, rate }: Rated, attack: Attack, stats: AttackStats) => {
  const multishot = effectsOf(stats.multishot.totals);
  const { factors, dealt } = swingFactors({ shots, swings, multishot });
  const totals = rateStatsOf(attack, stats).flatMap((stat) => stat?.totals ?? []);
  const fireRate = factor('fireRate', rate, unique(effectsOf(totals)));
  return withShares([...factors, extraHitsOf(shots, dealt), fireRate]);
};

/**
 * The factors of the headline's burst DPS, whose product it is (ABA-409): a stance's combo with a
 * time, a swing on average at its swings a second, else the firing mode's shot at its fire rate.
 */
export const burstFactorsOf = (chosen: AttackMetrics, attack: Attack, stance?: StanceCombo) => {
  const { stats, rates } = chosen;
  if (stance?.time === undefined) {
    const shots = chosen.shots.map(({ shot }) => shot);
    return chainOf({ shots, swings: 1, rate: rates.effectiveFireRate }, attack, stats);
  }
  const { swings, time } = stance;
  const shots = swings.flatMap(({ hits }) =>
    hits.flatMap((hit) => hit.attack.shots.map(({ shot }) => shot)),
  );
  return chainOf({ shots, swings: swings.length, rate: swings.length / time }, attack, stats);
};
