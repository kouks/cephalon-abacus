import type { Proc } from '@abacus/data/schema/status';

import type { Assumptions } from '@/assumptions';
import type { BuiltAttack } from '@/build/buildAttack';
import type { DotRule } from '@/build/dotRules';
import { tierMultiplier } from '@/resolve/crit/critTiers';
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

/**
 * How much of a stack the hit's procs of a status are: each its own, or with hitProcsTickAsOne one for
 * all of a status that ticks alone, as likely as one came up (ABA-95, T-77).
 * shortcut: one is as likely as their count, at most 1, which is exact up to 100% status chance or
 * with a forced proc of the status and too likely above it; work it out from the roll if T-77 says so.
 */
const stacksOf = (dot: DotRule, count: number, { hitProcsTickAsOne }: Assumptions) =>
  hitProcsTickAsOne && dot.ticksTogether !== true && dot.fuse === undefined
    ? Math.min(count, 1)
    : count;

/**
 * Each DoT proc the hit inflicts, once for each crit tier it can be of (BIBLE §8): its seed carries
 * the tier's multiplier, as the game's crit DoTs do (the wiki's Damage/Calculation page), and the
 * seeds of the procs it stands for.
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
    const stacks = stacksOf(dot, count, assumptions);
    return crit.tiers.map(({ tier, chance }): DotTrace => {
      const tierSeed = seed * tierMultiplier(tier, crit.multiplier.value) * (count / stacks);
      return {
        status,
        count: stacks,
        tier,
        chance,
        seed: tierSeed,
        times,
        ...tickOf(dot, tierSeed, context),
      };
    });
  });
};
