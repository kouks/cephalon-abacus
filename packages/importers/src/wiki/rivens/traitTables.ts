/**
 * The Riven Mods page's tables of base coefficients (ABA-342): one of the ordinary stats, one of
 * the spliced traits, each row a stat's name parts and its `b` for each class.
 */
import type { RivenKind } from '@abacus/data/schema/rivenTrait';
import { RIVEN_KINDS } from '@abacus/data/schema/rivenTrait';

import { cellsOf, plainOf } from '../evolutions/wikitext';
import { field } from '../read';

/** The tables, by caption, and whether their stats are spliced traits. */
const TABLES: Readonly<Record<string, boolean>> = {
  'Ordinary attribute base coefficients (b)': false,
  'Spliced attribute base coefficients (b)': true,
};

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

const numberOf = (content: string, effect: string): number | undefined => {
  const words = wordsOf(content);
  if (words === undefined) return undefined;
  const value = Number(words);
  if (Number.isNaN(value)) throw new Error(`Riven Mods, ${effect}: "${words}" isn't a coefficient`);
  return value;
};

const rowOf = (row: string, spliced: boolean): TraitRow | undefined => {
  const [effect, prefix, suffix, ...classes] = cellsOf(row).map(({ content }) => content);
  if (effect === undefined || prefix === undefined || suffix === undefined) return undefined;
  const name = wordsOf(effect) ?? '';
  const coefficients = RIVEN_KINDS.flatMap((kind, at) => {
    const value = numberOf(classes[at] ?? '–', name);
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
      .find((text) => plainOf(/\n\|\+(.*)/.exec(text)?.[1] ?? '') === caption);
    if (table === undefined) throw new Error(`Riven Mods has no table "${caption}"`);
    return tableRows(table, spliced);
  });
