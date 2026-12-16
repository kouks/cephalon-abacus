import type { Stat } from './vocabulary';
import {
  FACTIONS,
  FLAT_STATS,
  IGNORED_SENTENCES,
  IGNORED_STATS,
  PERCENT_STATS,
} from './vocabulary';
import { SQUAD_STATS } from './squad';

/** An effect without its condition: what a stat sentence says. */
export type Bare = {
  readonly bucket: string;
  readonly op: 'STACKING_MULTIPLY' | 'ADD';
  readonly value: number | { readonly value: number; readonly times: readonly string[] };
  readonly filter?: NonNullable<Stat['filter']>;
};

/** No float noise from the text's decimals: 1.55 − 1 is 0.55. */
const tidy = (value: number) => Number(value.toPrecision(12));

const bare = (stat: Stat | undefined, value: number): Bare | undefined => {
  if (stat === undefined) return undefined;
  const { bucket, op = 'STACKING_MULTIPLY', times, filter } = stat;
  return {
    bucket,
    op,
    value: times === undefined ? tidy(value) : { value: tidy(value), times: [times] },
    ...(filter === undefined ? {} : { filter }),
  };
};

const NUMBER = String.raw`([+-]?\d+(?:\.\d+)?)`;

type Shape = readonly [RegExp, (n: number, words: readonly string[]) => Bare | undefined];

/** Each shape a stat sentence takes, and the effect it is if its words have a rule. */
const SHAPES: readonly Shape[] = [
  [new RegExp(`^${NUMBER}% (.+)$`), (n, [name = '']) => bare(PERCENT_STATS[name], n / 100)],
  [
    // Update 45's auras write it with a capital: "Squad Receives +12% Status Chance".
    new RegExp(`^Squad [Rr]eceives ${NUMBER}% (.+)$`),
    (n, [name = '']) => bare(SQUAD_STATS[name] ?? PERCENT_STATS[name], n / 100),
  ],
  [
    // Holster Amp's "On Equip: Squad gains 60% Weapon Damage for 3s".
    new RegExp(`^Squad gains ${NUMBER}% (.+)$`),
    (n, [name = '']) => bare(SQUAD_STATS[name] ?? PERCENT_STATS[name], n / 100),
  ],
  [
    // An aura's cost to the player who wears it: Melee Guidance's "You lose 6s Melee Combo Duration".
    new RegExp(`^You lose ${NUMBER}([ms]?) (.+)$`),
    (n, [unit, name = '']) => {
      const stat = FLAT_STATS[name];
      return stat?.unit === unit ? bare(stat, -n) : undefined;
    },
  ],
  [
    new RegExp(`^x${NUMBER} Damage to (.+)$`),
    (n, [name = '']) => {
      const group = FACTIONS[name];
      return group === undefined ? undefined : bare({ bucket: `damage.faction.${group}` }, n - 1);
    },
  ],
  [
    new RegExp(`^${NUMBER}([ms]?) (.+)$`),
    (n, [unit, name = '']) => {
      const stat = FLAT_STATS[name];
      return stat?.unit === unit ? bare(stat, n) : undefined;
    },
  ],
  [new RegExp(`^Enemies lose ${NUMBER}% Armor$`), (n) => bare({ bucket: 'enemy.armor' }, n / 100)],
  [
    new RegExp(`^Enemies lose ${NUMBER}% Shield Capacity$`),
    (n) => bare({ bucket: 'enemy.shield-capacity' }, n / 100),
  ],
];

/** Whether the sentence is about something the engine doesn't model. */
export const isIgnored = (sentence: string): boolean =>
  IGNORED_SENTENCES.some((pattern) => pattern.test(sentence)) ||
  IGNORED_STATS.has(sentence.replace(new RegExp(`^${NUMBER}% `), ''));

/** What a stat sentence adds, its damage types' colour tags aside; undefined: no rule for it. */
export const statOf = (sentence: string): Bare | undefined => {
  const text = sentence.replace(/<DT_\w+>/g, '');
  for (const [shape, effect] of SHAPES) {
    const match = shape.exec(text);
    if (match) return effect(Number(match[1]), match.slice(2));
  }
  return undefined;
};
