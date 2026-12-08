import type { Proc } from '@abacus/data/schema/status';

import type { Assumptions } from '@/assumptions';
import type { BuiltAttack } from '@/build/buildAttack';
import type { DotRule } from '@/build/dotRules';
import { shareMultiplier } from '@/resolve/crit/critTiers';
import type { HitCrit } from '@/resolve/crit/hitCrit';
import type { Met } from '@/resolve/factors/layerFactors';
import type { Target } from '@/resolve/target';
import type { DotTrace, Factor } from '@/trace/hitTrace';

import { seedOf } from './seed';
import { tickOf } from './tick';
import { tickTimes } from './tickTimes';

/** What a hit leaves its procs: the procs, its crit, its chain of factors, and what it met. */
type Inflicted = {
  readonly procs: readonly Proc[];
  readonly crit: HitCrit;
  readonly chain: readonly Factor[];
  readonly met: Met | undefined;
  readonly target: Target;
};

/** A stack of a hit's procs of a status: how many procs it is of, and how likely it is. */
type Stack = { readonly procs: number; readonly share: number };

/**
 * The stacks the hit's procs of a status make: each its own, or with hitProcsTickAsOne one for all
 * of a status that ticks alone (ABA-95, T-77), of the whole count or one more, as likely as that.
 * shortcut: the count is a whole number or the one more, which is exact up to 100% status chance or
 * with forced procs and a chance of one more; work it out from the roll for more.
 */
const stacksOf = (dot: DotRule, count: number, { hitProcsTickAsOne }: Assumptions) => {
  if (!hitProcsTickAsOne || dot.ticksTogether === true || dot.fuse !== undefined)
    return [{ procs: 1, share: count }];
  const whole = Math.floor(count);
  const more = count - whole;
  const stacks: readonly Stack[] = [
    { procs: whole, share: 1 - more },
    { procs: whole + 1, share: more },
  ];
  return stacks.filter(({ procs, share }) => procs > 0 && share > 0);
};

/**
 * Each DoT proc the hit inflicts, once for each crit tier it can be of (BIBLE §8): its seed carries
 * the tier's multiplier, as the game's crit DoTs do (the wiki's Damage/Calculation page), and the
 * seeds of the procs its stack is of.
 */
export const dotsOf = (built: BuiltAttack, inflicted: Inflicted): readonly DotTrace[] => {
  const { procs, crit, chain, met, target } = inflicted;
  const { procTotals, totals, assumptions, stats } = built;
  const seed = seedOf(chain, assumptions);
  const context = { procTotals, totals, target, met, assumptions };
  return procs.flatMap(({ status, count }) => {
    const dot = built.dots.get(status);
    if (dot === undefined) return [];
    const times = tickTimes(dot, stats.statusDuration.value, assumptions);
    return stacksOf(dot, count, assumptions).flatMap(({ procs: many, share }) =>
      crit.tiers.map((entry): DotTrace => {
        const { tier, chance, boost } = entry;
        const tierSeed = seed * shareMultiplier(entry, crit.multiplier.value) * many;
        return {
          status,
          count: share,
          tier,
          ...(boost === undefined ? {} : { boost }),
          chance,
          seed: tierSeed,
          times,
          ...tickOf(dot, tierSeed, context),
        };
      }),
    );
  });
};
