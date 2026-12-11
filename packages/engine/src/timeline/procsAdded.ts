import type { Library } from '@abacus/data/load/library';
import type { Proc, Status } from '@abacus/data/schema/status';

import type { BuiltAttack } from '@/build/buildAttack';
import type { HitResult } from '@/resolve/resolveHit';

import type { EnemyState } from './enemyState';
import { stackDotOf } from './stackDot';
import type { StackDot, Statuses } from './statuses';
import { addStack } from './statuses';
import type { Capped } from './statusRules';
import { statusRuleOf } from './statusRules';

/** A hit, how much of one it is, and the attack as built for its part, whose procs' ticks read it. */
type Procced = { readonly hit: HitResult; readonly amount: number; readonly built: BuiltAttack };

type Landed = {
  readonly hits: readonly Procced[];
  /** What status duration multiplies a proc's duration by. */
  readonly scale: number;
};

type Where = { readonly library: Library; readonly enemy: Capped };

/**
 * How long a proc's stack lasts: its status's duration × status duration, or, for one that grows with
 * the combo (Lifted), more by each tier of the hit's, and not extended (the wiki's Lifted page).
 */
const durationOf = (status: Status, scale: number, combo = 1) => {
  const { duration = Number.POSITIVE_INFINITY, perComboTier } = status;
  return perComboTier === undefined ? duration * scale : duration + perComboTier * (combo - 1);
};

type Added = readonly [Proc, number, StackDot | undefined, BuiltAttack, number];

/**
 * The statuses after a pellet: each hit's procs and the stacks modules inflicted on them (BIBLE §13),
 * as shares of it, under the enemy's caps.
 */
export const procsAdded = (state: EnemyState, { hits, scale }: Landed, where: Where): Statuses => {
  const enemy = { ...where.enemy, hasOverguard: state.left.overguard > 0 };
  const procs = hits.flatMap(({ hit, amount, built }) => [
    ...hit.trace.procs.map((proc): Added => [
      proc,
      amount,
      stackDotOf(proc.status, { built, dots: hit.trace.dots }, state.at),
      built,
      hit.trace.pellet,
    ]),
    // shortcut: an inflicted stack carries no DoT seed, as only Cold is inflicted; add one with a DoT's.
    ...(hit.trace.inflicted ?? []).map(({ status, count }): Added => [
      { status, count },
      amount,
      undefined,
      built,
      hit.trace.pellet,
    ]),
  ]);
  return procs.reduce((statuses, [{ status, count }, amount, dot, built, pellet]) => {
    const rule = statusRuleOf(status, where.library, enemy);
    const duration = durationOf(rule.status, scale, built.combo);
    const added = { status, at: state.at, amount: count * amount, duration, dot, pellet };
    return addStack(statuses, added, rule);
  }, state.statuses);
};
