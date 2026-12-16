import { ALL_FACTIONS } from '@abacus/data/load/findBucket';

import { aggregate, joinTotals } from '@/build/aggregate';
import { memberTotal } from '@/build/stats/moddedStat';
import type { BucketTotals } from '@/build/totalBuckets';
import type { Target } from '@/resolve/target';
import type { Factor } from '@/trace/hitTrace';

import { effectsOf, factor } from './factor';

/** 1 + F: the bonuses against the target's faction, and those against all (BIBLE §5). */
export const factionFactor = (totals: BucketTotals, { faction }: Target): Factor => {
  const group = faction?.factionModGroup;
  const groups = group === undefined ? [] : [memberTotal(totals, `damage.faction.${group}`)];
  const bonus = joinTotals(memberTotal(totals, `damage.faction.${ALL_FACTIONS}`), ...groups);
  return factor('faction', aggregate(bonus, 1), effectsOf([bonus]));
};

const FINAL = 'damage.final.';

/** Each final multiplier stands on its own (BIBLE §5). */
export const finalFactors = (totals: BucketTotals): readonly Factor[] =>
  [...totals]
    .filter(([bucket]) => bucket.startsWith(FINAL))
    .map(([bucket, total]) =>
      factor(`final.${bucket.slice(FINAL.length)}`, aggregate(total, 1), effectsOf([total])),
    );

/**
 * Headshot damage a second time, on the ticks of a head hit's procs, as faction counts: Primary
 * Deadhead's +30% is in the seed and on the tick (T-90). Elsewhere: none.
 */
export const headshotFactor = (procTotals: BucketTotals): Factor => {
  const total = memberTotal(procTotals, 'headshot.damage');
  return factor('headshot', aggregate(total, 1), total.contributions);
};

/** Body shot damage a second time, on the ticks of a body hit's procs, as headshot damage counts (Meticulous Aim's page: "always applied twice" to them). */
export const bodyshotFactor = (procTotals: BucketTotals): Factor => {
  const total = memberTotal(procTotals, 'bodyshot.damage');
  return factor('bodyPart', aggregate(total, 1), total.contributions);
};
