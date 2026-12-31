import type { Library } from '@abacus/data/load/library';
import type { DamageType } from '@abacus/data/schema/damageType';
import type { Status, StatusEffect } from '@abacus/data/schema/status';

import type { BuiltAttack } from '@/build/buildAttack';
import type { LayersLeft } from '@/resolve/applyHit';
import type { PartsLeft } from '@/resolve/parts';
import type { Taken } from '@/resolve/taken';

import type { EnemyDeath } from './events';
import type { Gate } from './gate';
import type { Ramps } from './ramp';
import { rampedValue } from './ramp';
import type { Statuses } from './statuses';
import { NO_STATUSES, stacksAt } from './statuses';

/** What a Sentient has adapted to in a fight, and the damage of each type since its last gate. */
export type Adapted = {
  readonly adapted: readonly DamageType[];
  readonly tally: ReadonlyMap<DamageType, number>;
};

/**
 * One enemy as the hits find it: when, what is left of each layer, and the statuses on it, which
 * every hit reads and writes (BIBLE §3).
 */
export type EnemyState = {
  readonly at: number;
  readonly left: LayersLeft;
  readonly statuses: Statuses;
  /** The shield gate's window, once shields broke (BIBLE §10). Absent: shut. */
  readonly gate?: Gate;
  /** Where each ramping effect began, as Heat's armor strip (BIBLE §8). Absent: none. */
  readonly ramps?: Ramps;
  /** What a Sentient has adapted to (BIBLE §10). Absent: what the scenario says. */
  readonly adaptation?: Adapted;
  /** What its parts with health of their own have left (BIBLE §11). Absent: it has none. */
  readonly parts?: PartsLeft;
  /** When each status's stacks last collapsed (ABA-660): their ticks have landed. Absent: none has. */
  readonly collapsed?: ReadonlyMap<string, number>;
  /** The base armor hits took off for good: Shattering Impact's (ABA-507). Absent: none. */
  readonly shattered?: number;
};

/** The enemy as the scenario has it, with no statuses yet. */
export const stateOf = (left: LayersLeft, at = 0): EnemyState => ({
  at,
  left,
  statuses: NO_STATUSES,
});

/** `first` for one stack and `more` for each after it; below one, a share of the first. */
const linearAt = ({ first, more }: StatusEffect, stacks: number): number =>
  stacks <= 1 ? first * Math.max(stacks, 0) : first + more * (stacks - 1);

/**
 * How strong a status's effect is at a number of stacks (BIBLE §8). One that is worth `atMost` at the
 * status's most stacks (Cold's Frozen) heads for it from one stack below; in expected value, stacks
 * are shares.
 */
export const strengthAt = (effect: StatusEffect, stacks: number, most?: number): number => {
  const { atMost } = effect;
  if (atMost === undefined || most === undefined || stacks <= most - 1) {
    return linearAt(effect, stacks);
  }
  const below = linearAt(effect, most - 1);
  return below + (atMost - below) * Math.min(stacks - (most - 1), 1);
};

const mostOf = ({ stacking }: Status) => (stacking.kind === 'capped' ? stacking.most : undefined);

const takenOne = (status: Status, { bucket, op, scope }: StatusEffect, value: number): Taken => ({
  source: { id: status.id, name: status.name },
  bucket,
  op,
  value,
  ...(scope === undefined ? {} : { scope }),
});

/** A status's effects at its stacks, a ramping one at its most: as a scenario puts it on. */
const takenOf = (status: Status, stacks: number) =>
  (status.effects ?? []).map((effect) =>
    takenOne(status, effect, strengthAt(effect, stacks, mostOf(status))),
  );

/** What statuses do to the hits that meet the enemy, by their stacks (BIBLE §8). */
export const takenOfStacks = (
  stacks: Iterable<readonly [string, number]>,
  library: Pick<Library, 'statuses'>,
): readonly Taken[] =>
  [...stacks].flatMap(([id, count]) => {
    const status = library.statuses.get(id);
    return status === undefined || count <= 0 ? [] : takenOf(status, count);
  });

/** An effect's worth now: at its stacks while it has some, or, if it ramps, at its step. */
const valueNow = (status: Status, effect: StatusEffect, state: EnemyState) => {
  if (effect.ramp !== undefined) return rampedValue(status, effect, state);
  const stacks = stacksAt(state.statuses, status.id, state.at);
  return stacks > 0 ? strengthAt(effect, stacks, mostOf(status)) : 0;
};

/**
 * What the statuses on the enemy do to the hits that meet it, at the state's time: Heat's strip as
 * far as it has ramped, and on as it comes back, once its stacks have ended (BIBLE §8).
 */
export const takenFrom = (
  state: EnemyState,
  library: Pick<Library, 'statuses'>,
): readonly Taken[] =>
  [...state.statuses.keys()].flatMap((id) => {
    const status = library.statuses.get(id);
    if (status === undefined) return [];
    return (status.effects ?? []).flatMap((effect) => {
      const value = valueNow(status, effect, state);
      return value === 0 ? [] : [takenOne(status, effect, value)];
    });
  });

/** The enemy dies at the moment its health is gone, of the attack that took the last of it. */
export const deathOf = (
  { left }: EnemyState,
  at: number,
  by: BuiltAttack | undefined,
): readonly EnemyDeath[] =>
  left.health <= 0 ? [{ kind: 'enemyDeath', at, ...(by === undefined ? {} : { by }) }] : [];
