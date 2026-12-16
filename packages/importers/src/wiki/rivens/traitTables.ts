/**
 * The Riven Mods page's tables of base values at rank 8 (ABA-342, ABA-491): one of the ordinary
 * stats, one of the spliced traits, each row a stat's name parts and its value for each class.
 */
import type { RivenKind } from '@abacus/data/schema/rivenTrait';
import { RIVEN_KINDS } from '@abacus/data/schema/rivenTrait';

import { cellsOf, plainOf } from '../evolutions/wikitext';
import { field } from '../read';

/** The tables, by the start of their caption, and whether their stats are spliced traits. */
const TABLES: Readonly<Record<string, boolean>> = {
  'Attributes and their base value': false,
  'Traits and their base values': true,
};

/** The stats the page says to give a negative `b`, which it lists unsigned. */
const NEGATIVE: ReadonlySet<string> = new Set([
  'Weapon Recoil',
  'Ammo Efficiency',
  'Chance to Gain Combo Count',
]);

/** The columns both tables have, the classes in `RIVEN_KINDS`' order. */
const HEADER = [
  'Effect',
  'Prefix/Core',
  'Suffix',
  'Rifle',
  'Shotgun',
  'Pistol / Kitgun',
  'Archgun',
  'Melee / Zaw',
].join(' !! ');

export type TraitRow = {
  /** The Effect cell as the reader sees it, footnote marks left out. */
  readonly effect: string;
  readonly spliced: boolean;
  readonly prefix?: string;
  readonly suffix?: string;
  readonly coefficients: Partial<Record<RivenKind, number>>;
};

/** A cell's words, or nothing where it is a dash. */
const wordsOf = (content: string) => {
  const words = plainOf(content.replace(/<sup>.*?<\/sup>/g, ''));
  return words === '–' || words === '-' ? undefined : words;
};

/**
 * A cell's `b`, as the page says to find it: its rank 8 value ÷ 90, a percentage's ÷ 9000, a
 * faction's `x0.45` and a time's `8.1s` too, and negative for the stats it names.
 */
const coefficientOf = (content: string, effect: string): number | undefined => {
  const words = wordsOf(content);
  if (words === undefined) return undefined;
  const [, value, unit] = /^x?(\d+(?:\.\d+)?)(%|s|m)?$/.exec(words) ?? [];
  if (value === undefined) throw new Error(`Riven Mods, ${effect}: "${words}" isn't a base value`);
  const b = Number((Number(value) / (unit === '%' ? 9000 : 90)).toPrecision(12));
  return NEGATIVE.has(effect) ? -b : b;
};

const rowOf = (row: string, spliced: boolean): TraitRow | undefined => {
  const [effect, prefix, suffix, ...classes] = cellsOf(row).map(({ content }) => content);
  if (effect === undefined || prefix === undefined || suffix === undefined) return undefined;
  const name = wordsOf(effect) ?? '';
  const coefficients = RIVEN_KINDS.flatMap((kind, at) => {
    const value = coefficientOf(classes[at] ?? '–', name);
    return value === undefined ? [] : [[kind, value] as const];
  });
  return {
    effect: name,
    spliced,
    ...field('prefix', wordsOf(prefix)),
    ...field('suffix', wordsOf(suffix)),
    coefficients: Object.fromEntries(coefficients),
  };
};

const tableRows = (table: string, spliced: boolean): readonly TraitRow[] => {
  const [, header = '', ...rows] = table.split(/\n\|-/);
  if (header.trim().slice(1).trim() !== HEADER) {
    throw new Error(`Riven Mods: a table's columns aren't ${HEADER}: ${header.trim()}`);
  }
  return rows.flatMap((row) => rowOf(row, spliced) ?? []);
};

/** Every row of both tables, the ordinary stats' first. It throws where either isn't there. */
export const traitRowsOf = (wikitext: string): readonly TraitRow[] =>
  Object.entries(TABLES).flatMap(([caption, spliced]) => {
    const table = wikitext
      .split('{|')
      .map((text) => text.split('\n|}')[0] ?? '')
      .find((text) => plainOf(/\n\|\+(.*)/.exec(text)?.[1] ?? '').startsWith(caption));
    if (table === undefined) throw new Error(`Riven Mods has no table "${caption}"`);
    return tableRows(table, spliced);
  });
