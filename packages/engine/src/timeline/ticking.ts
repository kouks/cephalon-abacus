import type { BuiltAttack } from '@/build/buildAttack';
import type { DotRule } from '@/build/dotRules';
import { attackerSide } from '@/resolve/dot/tick';
import type { Target } from '@/resolve/target';
import type { Factor, HitTrace, TickStack } from '@/trace/hitTrace';

import type { PelletHit } from './pellet';

/**
 * What a tick needs (BIBLE §8): of a DoT proc on the enemy, and when its ticks after the next one land;
 * or of a pulse of a status whose stacks tick together, which has no ticks of its own to come.
 */
export type Ticking = {
  readonly dot: DotRule;
  /**
   * The attack as built for the part the hit struck, without the statuses on the enemy: each tick
   * reads those as they are when it lands.
   */
  readonly built: BuiltAttack;
  readonly seed: number;
  /**
   * How much of a tick it is. Of a proc: as much of a pellet as the hit, its share of a proc, its
   * tier's chance. Of a pulse: how likely it is to have a stack at all.
   */
  readonly share: number;
  /** The stacks it is of: a proc's one, or a pulse's every one. */
  readonly stacks: readonly TickStack[];
  /** The attacker's side of every tick, which the proc keeps from the hit. */
  readonly attacker: readonly Factor[];
  /** When the ticks after the next one land, in simulated seconds. */
  readonly later: readonly number[];
  /** When the hit that inflicted it landed. Absent: a pulse's, which no hit alone did. */
  readonly since?: number;
};

/** The next tick of a DoT proc. */
export type ProcTick = { readonly kind: 'procTick'; readonly at: number; readonly proc: Ticking };

type Landing = { readonly at: number; readonly target: Target };

/** What of a hit its procs need: the attack as built for the part, its share, and its DoT procs. */
type Inflicting = Pick<PelletHit, 'built' | 'amount'> & {
  readonly hit: { readonly trace: Pick<HitTrace, 'dots'> };
};

/** A proc's next tick, if it has one left. */
export const nextTick = (proc: Ticking, times: readonly number[]): readonly ProcTick[] => {
  const [at, ...later] = times;
  return at === undefined ? [] : [{ kind: 'procTick', at, proc: { ...proc, later } }];
};

/**
 * The first tick of each DoT proc a hit inflicts, of each crit tier it can be of, but for statuses whose
 * stacks tick together on the enemy's pulse instead (T-51), or go off on their fuse (Blast).
 */
export const firstTicks = (
  { built, amount, hit }: Inflicting,
  { at, target }: Landing,
): readonly ProcTick[] =>
  hit.trace.dots.flatMap(({ status, count, chance, seed, times }) => {
    const dot = built.dots.get(status);
    const share = amount * count * chance;
    const isOwn = dot !== undefined && dot.ticksTogether !== true && dot.fuse === undefined;
    if (!isOwn || share <= 0) return [];
    const attacker = attackerSide(dot, seed, {
      procTotals: built.procTotals,
      assumptions: built.assumptions,
      target,
    });
    const stacks = [{ share, seed }];
    const proc = { dot, built, seed, share, stacks, attacker, later: [], since: at };
    return nextTick(
      proc,
      times.map((time) => at + time),
    );
  });
