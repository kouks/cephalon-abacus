import type { Library } from '@abacus/data/load/library';
import type { Proc } from '@abacus/data/schema/status';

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

/** The statuses after a pellet: each hit's procs, as shares of it, under the enemy's caps. */
export const procsAdded = (state: EnemyState, { hits, scale }: Landed, where: Where): Statuses => {
  const enemy = { ...where.enemy, hasOverguard: state.left.overguard > 0 };
  const procs = hits.flatMap(({ hit, amount, built }) =>
    hit.trace.procs.map((proc): readonly [Proc, number, StackDot | undefined] => [
      proc,
      amount,
      stackDotOf(proc.status, { built, dots: hit.trace.dots }, state.at),
    ]),
  );
  return procs.reduce((statuses, [{ status, count }, amount, dot]) => {
    const rule = statusRuleOf(status, where.library, enemy);
    const duration = (rule.status.duration ?? Number.POSITIVE_INFINITY) * scale;
    const added = { status, at: state.at, amount: count * amount, duration, dot };
    return addStack(statuses, added, rule);
  }, state.statuses);
};
