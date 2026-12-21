import { must } from '@abacus/data/assert';
import type { BodyPart } from '@abacus/data/schema/effect';
import type { DotStack } from '@abacus/data/schema/scenario';

import type { BuiltAttack } from '@/build/buildAttack';
import type { DotRule } from '@/build/dotRules';
import { tierMultiplier } from '@/resolve/crit/critTiers';
import type { Carried } from '@/hooks/registry';
import type { Defence } from '@/resolve/defence';
import { dealtBy } from '@/resolve/hookHits';
import type { Landing } from '@/resolve/chain';
import type { HitResult } from '@/resolve/resolveHit';
import { resolveHit } from '@/resolve/resolveHit';
import type { Target } from '@/resolve/target';
import type { TickStack } from '@/trace/hitTrace';

import { seedOf } from './seed';
import { joinRatio } from './inherit';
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

/**
 * DoT stacks on the enemy, as a scenario puts them there: those of another build come with the attack
 * that build makes on a part, whose hit seeds them and whose bonuses they carry (T-13).
 */
export type PulseStack = DotStack & {
  readonly buildFor?: (bodyParts: readonly BodyPart[]) => BuiltAttack;
};

type Struck = {
  /** One hit on the part, whose seed the stacks have, of their crit tiers. */
  readonly hit: Pick<HitResult, 'crit' | 'trace'>;
  readonly at: Landing;
  readonly defence: Defence;
};

/** A stack's seed and the attack it came from: the scenario's, or its own build's hit on the part. */
type Stacked = { readonly share: number; readonly seed: number; readonly built: BuiltAttack };

const seedOfHit = (built: BuiltAttack, hit: Pick<HitResult, 'crit' | 'trace'>, tier: number) =>
  seedOf(hit.trace.factors, built.assumptions) * tierMultiplier(tier, hit.crit.multiplier.value);

const stackedOf = (
  stated: PulseStack,
  built: BuiltAttack,
  { hit, at, defence }: Struck,
): Stacked => {
  const { tier, count: share, buildFor } = stated;
  if (buildFor === undefined) return { share, built, seed: seedOfHit(built, hit, tier) };
  const own = buildFor(at.part.bodyParts);
  return { share, built: own, seed: seedOfHit(own, resolveHit(own, { ...at, defence }), tier) };
};

/** A stack's seed as it joins a pulse that ticks with its first stack's bonuses, as a fight's does. */
const joined = (stack: Stacked, first: Stacked, pulse: { dot: DotRule; target: Target }) => ({
  share: stack.share,
  seed: stack.seed * joinRatio(stack.built, first.built, pulse),
});

const statusesOf = (dots: readonly DotStack[]) => [...new Set(dots.map(({ status }) => status))];

/** What the hits behind the stacks of each status dealt, on average, which Melee Afflictions reads. */
export const carriedBy = (
  built: BuiltAttack,
  struck: Struck,
  dots: readonly PulseStack[],
): ReadonlyMap<string, Carried> =>
  new Map(
    statusesOf(dots).map((status) => {
      const stacked = dots
        .filter((stated) => stated.status === status)
        .map((stated) => stackedOf(stated, built, struck));
      const stacks = stacked.reduce((sum, { share }) => sum + share, 0);
      const dealt = stacked.reduce(
        (sum, each) => sum + each.share * dealtBy(each.built, status, each.seed),
        0,
      );
      return [status, { stacks, dealt: dealt / stacks }];
    }),
  );

/** The seeds added up as the game adds them: one stack at a time, in binary32. */
const sumOf = (stacks: readonly TickStack[]) =>
  stacks.reduce(
    (sum, { share, seed }) =>
      Array.from({ length: share }).reduce<number>((each) => Math.fround(each + seed), sum),
    0,
  );

/**
 * The pulse of each status the stacks are of (BIBLE §8, T-51), if its stacks tick together: their seeds, each a hit's on the part with its crit tier's multiplier, added
 * up, and one +1; then the first stack's bonuses (T-13), the enemy's side on the layer it meets, and
 * what it shows and takes on each.
 */
export const pulsesOf = (
  built: BuiltAttack,
  struck: Struck,
  dots: readonly PulseStack[],
): readonly PulseResult[] => {
  const { target } = struck.at;
  return statusesOf(dots).flatMap((status) => {
    const dot = built.dots.get(status);
    if (dot?.ticksTogether !== true) return [];
    const stacked = dots
      .filter((stated) => stated.status === status)
      .map((stated) => stackedOf(stated, built, struck));
    const first = must(stacked[0], 'A status has a stack');
    const stacks = stacked.map((stack) => joined(stack, first, { dot, target }));
    const total = sumOf(stacks);
    const { procTotals, assumptions } = first.built;
    const attacker = attackerSide(dot, total, { procTotals, assumptions, target });
    const onLayers = tickOnLayers(dot, attacker, { built, target, defence: struck.defence });
    return [{ status, seed: total, stacks, ...onLayers }];
  });
};
