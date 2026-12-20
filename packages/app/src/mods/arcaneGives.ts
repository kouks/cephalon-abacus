import type { Effect } from '@abacus/data/schema/effect';
import type { Module } from '@abacus/data/schema/module';

import { amountOf, wordFor } from '@/buffs/bucketWords';

import { effectShareAt } from './cardLines';

/** More damage, crits, speed (fire rate, reload, ammo), or extra hits, projectiles and statuses. */
export type ArcaneMark = 'damage' | 'crit' | 'speed' | 'extra';

/** What an arcane gives: its mark, its amount, and the words that say it. */
export type ArcaneGives = {
  readonly mark: ArcaneMark;
  /** Absent where no one number says it: the mark stands alone. */
  readonly amount?: string;
  readonly what: string;
};

/**
 * The arcanes whose effects don't say what they give in a number: those of a hook, an extra hit or a
 * status, and those by the weapon's own stats. Each amount is its text's, at max rank.
 */
export const BY_HAND: Readonly<Record<string, ArcaneGives>> = {
  'arcane-pistoleer': { mark: 'speed', amount: '∞', what: 'ammo' },
  'cascadia-empowered': { mark: 'damage', amount: '+750', what: 'damage on a status' },
  'melee-afflictions': { mark: 'extra', amount: '+6', what: 'stacks of each status' },
  'melee-doughty': { mark: 'crit', amount: '+1x', what: 'crit damage for each 10% Puncture' },
  'melee-duplicate': { mark: 'extra', amount: '+100%', what: 'as a second hit' },
  'melee-influence': { mark: 'extra', amount: '20 m', what: 'reach for its statuses' },
  'melee-scourge': { mark: 'extra', amount: '+7', what: 'random statuses' },
  'primary-compression': { mark: 'damage', amount: '+100%', what: 'damage for each metre lost' },
  'primary-debilitate': { mark: 'extra', amount: '+100%', what: 'chance of a base status' },
  'primary-plated-round': { mark: 'damage', what: 'Damage by magazine size' },
  'secondary-cryogenic': { mark: 'extra', amount: '+3', what: 'Cold stacks' },
  'secondary-encumber': { mark: 'extra', amount: '+24%', what: 'chance of a second status' },
  'secondary-irradiate': { mark: 'extra', amount: '+180%', what: 'of the hit to enemies near' },
};

/** The bucket of what an arcane is for, where its first effect isn't it. */
const MAIN: Readonly<Record<string, string>> = { 'conjunction-voltage': 'multishot' };

/** The arcanes whose text names no most: a stack's amount, not all of the engine's. */
const BY_THE_STACK: ReadonlySet<string> = new Set([
  'melee-crescendo',
  'secondary-enervate',
  'secondary-kinship',
  'secondary-outburst',
]);

/** A bucket's mark, by its name's start; any other is damage. */
const MARKS: readonly (readonly [string, ArcaneMark])[] = [
  ['crit', 'crit'],
  ['fireRate', 'speed'],
  ['reload', 'speed'],
  ['ammo', 'speed'],
  ['multishot', 'extra'],
  ['status', 'extra'],
  ['combo', 'extra'],
];

const startOf =
  (bucket: string) =>
  ([start]: readonly [string, string]) =>
    bucket.startsWith(start);

/** An effect's value with all its stacks, or at the most its stat can give. */
const fullValue = ({ value, condition }: Effect, isByTheStack: boolean) => {
  if (typeof value === 'object') return value.max ?? value.value;
  return value * (isByTheStack ? 1 : (condition?.stacks?.max ?? 1));
};

/** What an arcane gives at a rank, with all its stacks (ABA-237): "+360%" damage. */
export const arcaneGives = (mod: Module, at: number): ArcaneGives => {
  const byHand = BY_HAND[mod.id];
  if (byHand !== undefined) return byHand;
  const main = MAIN[mod.id];
  const effect = mod.effects.find(({ bucket }) => main === undefined || bucket === main);
  // A hook, an extra hit or a status BY_HAND hasn't heard of.
  if (effect === undefined) return { mark: 'extra', what: mod.name };
  const value = fullValue(effect, BY_THE_STACK.has(mod.id)) * effectShareAt(mod, effect, at);
  return {
    mark: MARKS.find(startOf(effect.bucket))?.[1] ?? 'damage',
    // To hundredths, so a multiplier part of the way up its ranks fits the hexagon: 5.67x.
    amount: amountOf(effect, effect.op === 'MULTIPLY' ? Math.round(value * 100) / 100 : value),
    what: wordFor(effect.bucket) ?? 'damage',
  };
};
