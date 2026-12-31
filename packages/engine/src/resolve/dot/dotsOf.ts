import type { Proc } from '@abacus/data/schema/status';

import type { Assumptions } from '@/assumptions';
import type { BuiltAttack } from '@/build/buildAttack';
import type { DotRule } from '@/build/dotRules';
import { collapsedBy } from '@/hooks/procHooks';
import type { TierChance } from '@/resolve/crit/critTiers';
import { shareMultiplier } from '@/resolve/crit/critTiers';
import type { HitCrit } from '@/resolve/crit/hitCrit';
import type { Met } from '@/resolve/factors/layerFactors';
import { tickCapped } from '@/resolve/instanceCap';
import type { Target } from '@/resolve/target';
import type { DotTrace, Factor } from '@/trace/hitTrace';

import { keptOf, seedOf } from './seed';
import { tickOf } from './tick';
import { tickTimes } from './tickTimes';

/** What a hit leaves its procs: the procs, its crit, its chain of factors, and what it met. */
type Inflicted = {
  readonly procs: readonly Proc[];
  /** Those of `procs` that come on a 0-damage extra hit (Primary Debilitate's). Absent: none. */
  readonly extra?: readonly Proc[];
  /** Those of `procs` that come on a crit alone (Hunter Munitions'). Absent: none. */
  readonly critOnly?: readonly Proc[];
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
 * A hit's procs of a status, the faction their seeds count once more (an extra hit's do), and
 * whether they come on a crit alone.
 */
type Seeded = Proc & { readonly extraFaction?: number; readonly critOnly?: true };

const countOf = (procs: readonly Proc[], status: string) =>
  procs.reduce((sum, proc) => (proc.status === status ? sum + proc.count : sum), 0);

/**
 * The hit's own procs, then those its 0-damage extra hits inflict, which are stacks of their own and
 * count faction once more in their seeds (the wiki's Extra Hit page, T-110), then those of a crit.
 */
const seededOf = ({ procs, extra = [], critOnly = [], chain }: Inflicted): readonly Seeded[] => {
  const extraFaction = chain.find(({ name }) => name === 'faction')?.value ?? 1;
  const own = procs.map(({ status, count }) => ({
    status,
    count: count - countOf(extra, status) - countOf(critOnly, status),
  }));
  const crits = critOnly.map((proc) => ({ ...proc, critOnly: true as const }));
  return [...own, ...extra.map((proc) => ({ ...proc, extraFaction })), ...crits].filter(
    ({ count }) => count > 0,
  );
};

/** The crit tiers a proc can be of: a crit's alone those that crit, as likely as each of them. */
const tiersOf = <T extends TierChance>(tiers: readonly T[], critOnly: boolean): readonly T[] => {
  if (!critOnly) return tiers;
  const crits = tiers.filter(({ tier }) => tier > 0);
  const likely = crits.reduce((sum, { chance }) => sum + chance, 0);
  return likely > 0 ? crits.map((each) => ({ ...each, chance: each.chance / likely })) : [];
};

/**
 * Each DoT proc the hit inflicts, once for each crit tier it can be of (BIBLE §8): its seed carries
 * the tier's multiplier, as the game's crit DoTs do (the wiki's Damage/Calculation page), and the
 * seeds of the procs its stack is of.
 */
export const dotsOf = (built: BuiltAttack, inflicted: Inflicted): readonly DotTrace[] => {
  const { crit, chain, met, target } = inflicted;
  const { procTotals, totals, assumptions, stats } = built;
  const kept = keptOf(chain, assumptions);
  const hitSeed = seedOf(chain, assumptions);
  const context = { procTotals, totals, target, met, assumptions };
  const collapsed = built.procHooks === undefined ? [] : collapsedBy(built.procHooks);
  return seededOf(inflicted).flatMap(({ status, count, extraFaction, critOnly = false }) => {
    const seed = hitSeed * (extraFaction ?? 1);
    const dot = built.dots.get(status);
    if (dot === undefined) return [];
    const times = tickTimes(dot, stats.statusDuration.value, assumptions);
    const isAtOnce = collapsed.includes(status);
    const together = isAtOnce ? times.length : 1;
    return stacksOf(dot, count, assumptions).flatMap(({ procs: many, share }) =>
      tiersOf(crit.tiers, critOnly).map((entry): DotTrace => {
        const { tier, chance, boost } = entry;
        const multiplier = shareMultiplier(entry, crit.multiplier.value);
        const tierSeed = seed * multiplier * many;
        return {
          status,
          count: share,
          tier,
          ...(boost === undefined ? {} : { boost }),
          ...(extraFaction === undefined ? {} : { extraFaction }),
          chance,
          seed: tierSeed,
          made: { kept, tier: multiplier, procs: many },
          times,
          ...(isAtOnce ? { atOnce: true } : {}),
          ...tickCapped(tickOf(dot, tierSeed, context), together, assumptions),
        };
      }),
    );
  });
};
