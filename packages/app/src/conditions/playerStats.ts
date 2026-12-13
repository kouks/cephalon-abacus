import type { Effect } from '@abacus/data/schema/effect';
import type { Module } from '@abacus/data/schema/module';
import type { Player } from '@abacus/data/schema/player';

import { amountOf, wordFor } from '@/buffs/buffs';
import { formatBonus, formatShare, formatStat } from '@/format/numbers';

/** The player's stats a value can read, in the order their fields come (BIBLE §13). */
export const STATS = ['armor', 'shields', 'overshields', 'energy', 'maxEnergy'] as const;

export type Stat = (typeof STATS)[number];

export const STAT_NAMES: Readonly<Record<Stat, string>> = {
  armor: 'armor',
  shields: 'shields',
  overshields: 'overshields',
  energy: 'energy',
  maxEnergy: 'max energy',
};

/** The stat an effect's value reads, where it reads one. */
const statOf = ({ value }: Effect): Stat | undefined =>
  typeof value === 'number' ? undefined : STATS.find((stat) => value.times.includes(stat));

export const isAt90 = ({ condition }: Effect) => condition?.trigger === 'whileEnergyAt90';

/** The stats a module reads: those its values scale with, and energy where 90% of it is a switch. */
export const statsOf = ({ effects }: Module): readonly Stat[] => {
  const read = new Set(effects.map(statOf));
  return STATS.filter((stat) => read.has(stat) || (stat === 'energy' && effects.some(isAt90)));
};

/** Its first effect that reads the stat. */
export const readerOf = ({ effects }: Module, stat: Stat) =>
  effects.find((effect) => statOf(effect) === stat);

/**
 * What a value gives a stack at the stat set, as the engine has it: less `over`, in whole steps of
 * `per`, at most `max` (BIBLE §13).
 */
export const givenAt = ({ value: shape }: Effect, amount: number) => {
  if (typeof shape === 'number') return shape;
  const { value, power = 1, over = 0, per, max = Infinity } = shape;
  const past = Math.max(amount ** power - over, 0);
  return Math.min(value * (per === undefined ? past : Math.floor(past / per)), max);
};

/** What a stack is, where the effect's switch has stacks: a cast, for what a cast adds to. */
const stackOf = ({ condition }: Effect) => {
  if (condition?.stacks === undefined) return undefined;
  return condition.trigger === 'onAbilityCast' ? 'cast' : 'stack';
};

/** What the stat set gives, under its field: "+400% damage", "+52.5% multishot", "+75% a cast". */
export const givesWords = (effect: Effect, amount: number) => {
  const given = formatBonus(givenAt(effect, amount));
  const stack = stackOf(effect);
  return stack === undefined
    ? `${given} ${wordFor(effect.bucket) ?? 'damage'}`
    : `${given} a ${stack}`;
};

/** Its effect that adds stacks, each of which reads a stat: Secondary Surge's casts. */
const stackedOf = ({ effects }: Module) =>
  effects.find((effect) => stackOf(effect) !== undefined && statOf(effect) !== undefined);

export const isStackedReader = (module: Module) => stackedOf(module) !== undefined;

export type PlayerNote = { readonly text: string; readonly isWarning: boolean };

/** "150 of 150 energy set: meets 90%", or under it, a warning; none where no max energy is set. */
const at90Note = ({ energy = 0, maxEnergy = 0 }: Player): PlayerNote | undefined => {
  if (maxEnergy === 0) return undefined;
  const meets = energy >= 0.9 * maxEnergy;
  const set = `${formatStat(energy)} of ${formatStat(maxEnergy)} energy set`;
  return { text: `${set}: ${meets ? 'meets' : 'under'} 90%`, isWarning: !meets };
};

/** "A cast adds 0.5% of your energy: 1.75x at 150". */
const stackNote = (effect: Effect, player: Player): PlayerNote | undefined => {
  const stat = statOf(effect);
  if (stat === undefined || typeof effect.value === 'number') return undefined;
  const amount = player[stat] ?? 0;
  const adds = `A ${stackOf(effect) ?? 'stack'} adds ${formatShare(effect.value.value)} of your ${STAT_NAMES[stat]}`;
  return {
    text: `${adds}: ${amountOf(effect, givenAt(effect, amount))} at ${formatStat(amount)}`,
    isWarning: false,
  };
};

/** Under its name: whether the energy set meets 90% of the max, or what each stack adds. */
export const playerNoteOf = (module: Module, player: Player): PlayerNote | undefined => {
  if (module.effects.some(isAt90)) return at90Note(player);
  const stacked = stackedOf(module);
  return stacked === undefined ? undefined : stackNote(stacked, player);
};
