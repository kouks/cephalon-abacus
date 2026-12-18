import type { OnBreak } from '@abacus/data/schema/status';

import type { BuiltAttack } from '@/build/buildAttack';
import type { DotRule } from '@/build/dotRules';

import { layerLeft } from '@/resolve/defence';
import { statusDamageFactor } from '@/resolve/dot/statusDamage';
import { tickOnLayers } from '@/resolve/dot/tickOnLayers';
import { factor } from '@/resolve/factors/factor';
import { factionFactor } from '@/resolve/factors/bonusFactors';
import { withTaken } from '@/resolve/taken';
import type { Factor, TickTrace } from '@/trace/hitTrace';

import { facingNow } from './adapt';
import type { EnemyState } from './enemyState';
import { takenFrom } from './enemyState';
import type { Broken } from './broken';
import { isAnyBroken, leftAfter } from './broken';
import type { Fight } from './pellet';
import { rampsAfter } from './ramp';
import { addStack, stacksAt } from './statuses';
import { statusRuleOf } from './statusRules';

type Breaking = { readonly built: BuiltAttack; readonly fight: Fight };

/** One layer's break, and what a status on the enemy gives for it. */
export type Break = {
  /** The status whose stacks give it: Magnetic's, `disrupt`. */
  readonly status: string;
  readonly onBreak: OnBreak;
  readonly dot: DotRule;
  readonly layer: keyof Broken;
  readonly share: number;
  readonly stacks: number;
};

/**
 * The hit a break gives (T-49): the proc's tick before its bonuses, the stacks × the layer's most ×
 * the share per stack rounded to a whole number, over the proc's coefficient; then faction and status
 * damage. Magnetic's is 2 × round(stacks × most ÷ 240).
 */
const hitFactors = ({ onBreak, dot, layer, stacks }: Break, { built, fight }: Breaking) => [
  factor(
    'onBreak',
    Math.round(onBreak.tickPerStack * stacks * fight.most[layer]) / dot.coefficient,
  ),
  factionFactor(built.totals, fight.target),
  statusDamageFactor(built.procTotals, dot),
];

/**
 * The seed of the proc a break gives, whose ticks are (hit × status damage + 1) × the coefficient ×
 * the element × faction (T-49): status damage multiplies the seed again, but not the +1, as on every
 * tick (T-55). So the seed is the hit itself; with statusDamageOnTheOne, which puts status damage on
 * the +1, the hit + 1 ÷ status damage − 1. And 1 less without a +1 of its own (breakProcHasOne).
 */
export const procSeedOf = (hit: number, { built }: Breaking, dot: DotRule) => {
  const { breakProcHasOne, statusDamageOnTheOne } = built.assumptions;
  const own = breakProcHasOne ? 0 : 1;
  if (!statusDamageOnTheOne) return hit - own;
  const statusDamage = statusDamageFactor(built.procTotals, dot).value;
  return hit + 1 / statusDamage - 1 - own;
};

type Landed = { readonly state: EnemyState; readonly ticks: readonly TickTrace[] };

/**
 * The hit a break gives on the enemy as it is, and its seed: in full on the layer it meets, never at
 * the shield gate, as T-49's 266 on health beside a tick of 558 + 11 shows.
 */
export const breakHitOf = (state: EnemyState, broke: Break, { built, fight }: Breaking) => {
  const factors: Factor[] = hitFactors(broke, { built, fight });
  const seed = factors.reduce((product, { value }) => product * value, 1);
  const { left } = state;
  const defence = {
    ...facingNow(fight.defence, state),
    left,
    layer: layerLeft(left),
    gated: false,
  };
  const taken = withTaken(built, takenFrom(state, fight.library));
  return {
    seed,
    hit: tickOnLayers(broke.dot, factors, { built: taken, target: fight.target, defence }),
  };
};

/** One break's hit on the enemy as it is, and its proc's stack, whose seed the hit is. */
const landBreak = (state: EnemyState, broke: Break, breaking: Breaking): Landed => {
  const { built, fight } = breaking;
  const { seed, hit } = breakHitOf(state, broke, breaking);
  const { share, dot, onBreak } = broke;
  const duration = dot.duration * built.stats.statusDuration.value;
  const added = { status: onBreak.proc, at: state.at, amount: share, duration };
  const stack = {
    ...added,
    dot: { seed: procSeedOf(seed, breaking, dot), built, since: state.at },
  };
  const rule = statusRuleOf(onBreak.proc, fight.library, fight.enemy);
  const statuses = addStack(state.statuses, stack, rule);
  const landing = { library: fight.library, assumptions: built.assumptions };
  const { layer, damage } = hit;
  const tick: TickTrace = {
    t: state.at,
    status: onBreak.proc,
    share,
    seed,
    stacks: [],
    factors: hit.factors,
    damage,
    layer,
  };
  const left = leftAfter(state.left, [[share, hit.applied.left]]);
  return {
    state: { ...state, left, statuses, ramps: rampsAfter(state, statuses, landing) },
    ticks: [tick],
  };
};

/** The breaks the statuses on the enemy give, with as many of their stacks as it has now, if any. */
export const breaksOf = (
  state: EnemyState,
  broken: Broken,
  { built, fight }: Breaking,
): readonly Break[] =>
  (isAnyBroken(broken) ? [...state.statuses.keys()] : []).flatMap((status) => {
    const onBreak = fight.library.statuses.get(status)?.onBreak;
    const dot = onBreak === undefined ? undefined : built.dots.get(onBreak.proc);
    const stacks = stacksAt(state.statuses, status, state.at);
    if (onBreak === undefined || dot === undefined || stacks <= 0) return [];
    return onBreak.layers
      .filter((layer): layer is keyof Broken => layer !== 'health' && broken[layer] > 0)
      .map((layer) => ({ status, onBreak, dot, layer, share: broken[layer], stacks }));
  });

/**
 * What the statuses on the enemy give it when a layer they amplify has broken (BIBLE §8, T-49):
 * Magnetic's Electricity. A hit, of the Magnetic stacks the enemy has now × the layer's most ÷ 120,
 * with faction and status damage in it, on the layer it meets; and a proc of that seed, which ticks
 * on the enemy's pulse as long as status duration makes it. In expected value, as much of each as the
 * layer is likely to have broken. A trigger pull's breaks come once its pellets have landed.
 */
export const afterBreaks = (state: EnemyState, broken: Broken, breaking: Breaking): Landed =>
  breaksOf(state, broken, breaking).reduce<Landed>(
    (sofar, broke) => {
      const landed = landBreak(sofar.state, broke, breaking);
      return { state: landed.state, ticks: [...sofar.ticks, ...landed.ticks] };
    },
    { state, ticks: [] },
  );
