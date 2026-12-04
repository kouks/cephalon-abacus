import type { DotStack } from '@abacus/data/schema/scenario';

import type { BuiltAttack } from '@/build/buildAttack';
import { tierMultiplier } from '@/resolve/crit/critTiers';
import type { Defence } from '@/resolve/defence';
import type { HitResult } from '@/resolve/resolveHit';
import type { Target } from '@/resolve/target';
import type { TickStack } from '@/trace/hitTrace';

import { seedOf } from './seed';
import { attackerSide } from './tick';
import type { TickOnLayers } from './tickOnLayers';
import { tickOnLayers } from './tickOnLayers';

/** One pulse of the DoT stacks on the enemy, of one status, and what it does there (BIBLE §8). */
export type PulseResult = TickOnLayers & {
  readonly status: string;
  /** Its stacks' seeds added up, in binary32. */
  readonly seed: number;
  /** Each stated stack: how many, and the seed of one. */
  readonly stacks: readonly TickStack[];
};

type Struck = {
  /** One hit on the part, whose seed the stacks have, of their crit tiers. */
  readonly hit: Pick<HitResult, 'crit' | 'trace'>;
  readonly target: Target;
  readonly defence: Defence;
};

const statusesOf = (dots: readonly DotStack[]) => [...new Set(dots.map(({ status }) => status))];

/** The seeds added up as the game adds them: one stack at a time, in binary32. */
const sumOf = (stacks: readonly TickStack[]) =>
  stacks.reduce(
    (sum, { share, seed }) =>
      Array.from({ length: share }).reduce<number>((each) => Math.fround(each + seed), sum),
    0,
  );

/**
 * The pulse of each status the stacks are of (BIBLE §8, T-51), which `enemyDots` keeps to those whose
 * stacks tick together: their seeds, each a hit's on the part with its crit tier's multiplier, added
 * up, and one +1; then the enemy's side on the layer it meets, and what it shows and takes on each.
 */
export const pulsesOf = (
  built: BuiltAttack,
  { hit, target, defence }: Struck,
  dots: readonly DotStack[],
): readonly PulseResult[] => {
  const seed = seedOf(hit.trace.factors, built.assumptions);
  return statusesOf(dots).flatMap((status) => {
    const dot = built.dots.get(status);
    if (dot === undefined) return [];
    const stacks = dots
      .filter((stated) => stated.status === status)
      .map(({ tier, count }) => ({
        share: count,
        seed: seed * tierMultiplier(tier, hit.crit.multiplier.value),
      }));
    const total = sumOf(stacks);
    const attacker = attackerSide(dot, total, {
      procTotals: built.procTotals,
      assumptions: built.assumptions,
      target,
    });
    const onLayers = tickOnLayers(dot, attacker, { built, target, defence });
    return [{ status, seed: total, stacks, ...onLayers }];
  });
};
