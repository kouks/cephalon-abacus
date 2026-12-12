import type { Trigger } from '@abacus/data/schema/condition';
import type { Variable } from '@abacus/data/schema/effect';
import type { Player } from '@abacus/data/schema/player';

import { conditionalKey, switchOf } from './conditionals';
import type { Collected, CollectedEffect, Conditional, Contribution } from './types';

/**
 * What effects scale with in a fight, besides stacks: the status types and the stacks of each status
 * on the enemy a hit meets, and the combo. Ability strength is taken as they're collected.
 */
export type Variables = {
  readonly statusType: number;
  readonly comboTier: number;
  /** The stacks of the status each damage type procs, on the enemy the hit meets. Absent: none. */
  readonly stacksOf?: ReadonlyMap<string, number>;
  /** The player's armor, shields and energy. Absent: none. */
  readonly player?: Player;
};

type Scaling = Exclude<Variable, 'stack' | 'abilityStrength'>;

const isScaling = (name: Variable): name is Scaling =>
  name !== 'stack' && name !== 'abilityStrength';

const PLAYER: ReadonlySet<string> = new Set([
  'armor',
  'shields',
  'overshields',
  'energy',
  'maxEnergy',
]);

const isPlayers = (name: Scaling): name is keyof Player => PLAYER.has(name);

const variableOf = (name: Scaling, variables: Variables): number => {
  if (name === 'statusType' || name === 'comboTier') return variables[name];
  if (isPlayers(name)) return variables.player?.[name] ?? 0;
  return variables.stacksOf?.get(name.slice('stacksOf:'.length)) ?? 0;
};

/** Less `over`, never below none, in whole steps of `per` (BIBLE §13). */
const shaped = (amount: number, { over = 0, per }: NonNullable<CollectedEffect['shape']>) => {
  const past = Math.max(amount - over, 0);
  return per === undefined ? past : Math.floor(past / per);
};

/** No statuses on the target, and no combo. */
export const NO_VARIABLES: Variables = { statusType: 0, comboTier: 0 };

/** Stacks by conditional key. */
export type Stacks = ReadonlyMap<string, number>;

/** The stacks the build's switches start it with. */
export const startingStacks = ({ conditionals }: Collected): Stacks =>
  new Map(conditionals.map(({ key, stacks }) => [key, stacks]));

export type Moment = { readonly stacks: Stacks; readonly variables: Variables };

const valueOf = (
  { value, times, shape }: CollectedEffect,
  stacks: number,
  variables: Variables,
) => {
  const scaling = times.filter(isScaling);
  const amount = scaling.reduce((product, name) => product * variableOf(name, variables), 1);
  const whole =
    value * stacks * (shape === undefined || scaling.length === 0 ? amount : shaped(amount, shape));
  return shape?.max === undefined ? whole : Math.min(whole, shape.max);
};

const contribute = (
  effect: CollectedEffect,
  conditionals: ReadonlyMap<string, Conditional>,
  { stacks, variables }: Moment,
): Contribution => {
  const { source, bucket, op } = effect;
  const condition = switchOf(effect);
  if (condition === undefined) {
    return { source, bucket, op, value: valueOf(effect, 1, variables) };
  }
  const { trigger, requires = [] } = condition;
  const stacksOn = (name: Trigger) => stacks.get(conditionalKey(source.id, name)) ?? 0;
  const key = conditionalKey(source.id, trigger);
  const count = requires.every((name) => stacksOn(name) > 0) ? stacksOn(trigger) : 0;
  const maxStacks = conditionals.get(key)?.maxStacks ?? count;
  const conditional = { trigger, stacks: count, maxStacks };
  return { source, bucket, op, value: valueOf(effect, count, variables), conditional };
};

const isFelt = ({ op, value, conditional }: Contribution) =>
  conditional?.stacks !== 0 && (value !== 0 || op === 'OVERRIDE');

/** What these effects add to their buckets at a moment. Effects that add nothing are left out. */
export const contributionsOf = (
  effects: readonly CollectedEffect[],
  { conditionals }: Collected,
  moment: Moment,
): readonly Contribution[] => {
  const byKey = new Map(conditionals.map((conditional) => [conditional.key, conditional]));
  return effects.map((effect) => contribute(effect, byKey, moment)).filter(isFelt);
};
