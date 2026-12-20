import type { Trigger } from '@abacus/data/schema/condition';
import type { Variable } from '@abacus/data/schema/effect';
import type { Player } from '@abacus/data/schema/player';

import { conditionalKey, switchOf } from './conditionals';
import type { Collected, CollectedEffect, Conditional, Contribution } from './types';

/** What an attack's stats and damage come to, which some effects scale with (BIBLE §13). */
export type AttackVariables = {
  /** Its own explosion's radius before mods, or else the widest it sets off (BIBLE §13). */
  readonly baseAoeRadius: number;
  readonly magazine: number;
  /** Each damage type's share of the damage, times the status chance. */
  readonly statusChanceOf: ReadonlyMap<string, number>;
};

/**
 * What effects scale with in a fight, besides stacks: the status types and the stacks of each status
 * on the enemy a hit meets, and the combo. Ability strength is taken as they're collected.
 */
export type Variables = {
  readonly statusType: number;
  readonly comboTier: number;
  /** The stacks of the status each damage type procs, on the enemy the hit meets. Absent: none. */
  readonly stacksOf?: ReadonlyMap<string, number>;
  /** The player's health, armor, shields and energy. Absent: none. */
  readonly player?: Player;
  /** The attack's own, once a first build of it has them. Absent: none. */
  readonly attack?: AttackVariables;
};

type Scaling = Exclude<Variable, 'stack' | 'abilityStrength' | 'abilityRange'>;

const isScaling = (name: Variable): name is Scaling =>
  name !== 'stack' && name !== 'abilityStrength' && name !== 'abilityRange';

const PLAYER: ReadonlySet<string> = new Set([
  'health',
  'armor',
  'shields',
  'overshields',
  'energy',
  'maxEnergy',
]);

const isPlayers = (name: string): name is keyof Player => PLAYER.has(name);

type Typed = Extract<Scaling, `${string}:${string}`>;

type Owned = Exclude<Scaling, Typed | 'statusType' | 'comboTier'>;

const isTyped = (name: Scaling): name is Typed => name.includes(':');

/** The stacks of a type's status on the enemy, or its share of the status chance. */
const typedOf = (name: Typed, { stacksOf, attack }: Variables) => {
  const [kind, type = ''] = name.split(':');
  return (kind === 'stacksOf' ? stacksOf : attack?.statusChanceOf)?.get(type) ?? 0;
};

/** The player's armor, shields and energy, or the attack's radius and magazine. */
const ownOf = (name: Owned, { player, attack }: Variables) =>
  (isPlayers(name) ? player?.[name] : attack?.[name]) ?? 0;

const variableOf = (name: Scaling, variables: Variables): number => {
  if (name === 'statusType' || name === 'comboTier') return variables[name];
  return isTyped(name) ? typedOf(name, variables) : ownOf(name, variables);
};

/** To the `power`, less `over`, never below none, in whole steps of `per` (BIBLE §13). */
const shaped = (
  amount: number,
  { power = 1, over = 0, per }: NonNullable<CollectedEffect['shape']>,
) => {
  const past = Math.max(amount ** power - over, 0);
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

/** The stacks a value counts: in whole steps of its `per`, where it scales with nothing else (ABA-636). */
const stacksIn = ({ times, shape, strength }: CollectedEffect, stacks: number) => {
  const isAlone = strength === undefined && times.length === 1 && times[0] === 'stack';
  return isAlone && shape?.per !== undefined ? Math.floor(stacks / shape.per) : stacks;
};

const valueOf = (effect: CollectedEffect, stacks: number, variables: Variables) => {
  const { value, times, shape, strength } = effect;
  const scaling = times.filter(isScaling);
  const start = strength ?? 1;
  const amount = scaling.reduce((product, name) => product * variableOf(name, variables), start);
  const bare = shape === undefined || (scaling.length === 0 && strength === undefined);
  const whole = value * stacksIn(effect, stacks) * (bare ? amount : shaped(amount, shape));
  return shape?.max === undefined ? whole : Math.min(whole, shape.max);
};

/**
 * What a value that scales read, and how much (ABA-340). shortcut: the first variable alone, as no
 * effect in the library scales with two; a list once one does.
 */
const readOf = ({ times }: CollectedEffect, variables: Variables) => {
  const what = times.find(isScaling);
  return what === undefined ? {} : { read: { what, amount: variableOf(what, variables) } };
};

const contribute = (
  effect: CollectedEffect,
  conditionals: ReadonlyMap<string, Conditional>,
  { stacks, variables }: Moment,
): Contribution => {
  const { source, bucket, op } = effect;
  const condition = switchOf(effect);
  const read = readOf(effect, variables);
  if (condition === undefined) {
    return { source, bucket, op, value: valueOf(effect, 1, variables), ...read };
  }
  const { trigger, requires = [] } = condition;
  const stacksOn = (name: Trigger) => stacks.get(conditionalKey(source.id, name)) ?? 0;
  const key = conditionalKey(source.id, trigger);
  const count = requires.every((name) => stacksOn(name) > 0) ? stacksOn(trigger) : 0;
  const maxStacks = conditionals.get(key)?.maxStacks ?? count;
  const conditional = { trigger, stacks: count, maxStacks };
  return { source, bucket, op, value: valueOf(effect, count, variables), conditional, ...read };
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
