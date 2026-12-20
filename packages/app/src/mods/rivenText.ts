/**
 * A riven's stats from the text OCR reads off its card (ABA-110): each line a number and a stat's
 * label, "+136.7% Critical Chance", "x1.46 Damage to Grineer", "-2.7m Range". Each label is the
 * closest stat's, since OCR misreads a letter or two; a line with a number that names no stat is
 * left out. A label that wraps is read with the line after it, or one soon after, and words OCR
 * found around a stat (the card's art, other text on the screen, an element's icon before its name)
 * are dropped.
 */
import { RIVEN_LABELS } from '@abacus/data/riven/rivenLines';
import type { RivenStatId } from '@abacus/data/riven/rivenStats';
import type { Module } from '@abacus/data/schema/module';

import { closest } from '@/ocr/closest';

import {
  fieldValueOf,
  isNegativeOf,
  NEGATIVE_IDS,
  POSITIVE_IDS,
  type RivenDraft,
  type Side,
  type StatDraft,
} from './rivenDraft';

/**
 * A number and the words after it, anywhere in a line: OCR puts noise either side, and reads an
 * element's icon between them as a mark or two, "+109.8% 2 Toxin" (ABA-372). A bare "7" is noise: a
 * stat's number has a sign, an "x", a "%" or decimals (ABA-354).
 */
const STAT =
  /(?=[+\-−–x×]|\d+(?:[.,]\d|\s*%))(?<sign>[+\-−–]?)\s*(?<times>[x×])?\s*(?<number>\d+(?:[.,]\d+)?)\s*[%ms]?\s+(?:[^\p{L}\s]{1,2}\s*)?(?<label>\p{L}.*)$/iu;

const STATS = POSITIVE_IDS.map((id) => ({ id, name: RIVEN_LABELS[id] }));

type Read = { readonly stat: RivenStatId; readonly value: number };

const shownIn = ({ sign = '', number = '0' }: Record<string, string | undefined>) =>
  (/[-−–]/u.test(sign) ? -1 : 1) * Number(number.replace(',', '.'));

/** How far under its first line OCR puts a wrapped label's second: the art's marks come between. */
const WRAP = 3;

/** The label's stat: all its words, then wrapped onto a line under it, then fewer words. */
const statOf = (label: string, under: readonly string[]) => {
  const words = label.split(/\s+/u);
  const tries = [
    label,
    ...under.map((line) => `${label} ${line}`),
    ...words.slice(0, -1).map((_, at) => words.slice(0, words.length - 1 - at).join(' ')),
  ];
  for (const each of tries) {
    const found = closest(each, STATS);
    if (found !== undefined) return found.item.id;
  }
  return undefined;
};

/** A line's stat and value; undefined where it names none. */
const statIn = (line: string, under: readonly string[]): Read | undefined => {
  const groups = STAT.exec(line)?.groups;
  const stat = groups === undefined ? undefined : statOf(groups['label'] ?? '', under);
  if (groups === undefined || stat === undefined) return undefined;
  return { stat, value: fieldValueOf(stat, shownIn(groups)) };
};

/** The stats a card's text names, each once, in the card's order, signed as it shows them. */
export const rivenStatsIn = (text: string): readonly Read[] => {
  const lines = text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '');
  const under = (at: number) =>
    lines.slice(at + 1, at + 1 + WRAP).filter((line) => !STAT.test(line));
  const found = lines.flatMap((line, at) => statIn(line, under(at)) ?? []);
  return found.filter(({ stat }, at) => found.findIndex((read) => read.stat === stat) === at);
};

/** The stats read, as the form takes them: up to three positives, then the first negative. */
export const draftOfRead = (stats: readonly Read[], side: Side): RivenDraft => {
  const isNegative = ({ stat, value }: Read) =>
    NEGATIVE_IDS.includes(stat) && isNegativeOf(stat, value, side);
  const positives: StatDraft[] = stats.filter((read) => !isNegative(read)).slice(0, 3);
  while (positives.length < 2) positives.push({});
  const negative = stats.find(isNegative);
  return negative === undefined ? { positives } : { positives, negative };
};

/** A kept riven as the form takes it, to edit (ABA-510): its stats read off its lines, its polarity. */
export const draftOfKept = (riven: Module, side: Side): RivenDraft => ({
  ...draftOfRead(rivenStatsIn((riven.description ?? []).join('\n')), side),
  ...(riven.polarity === undefined ? {} : { polarity: riven.polarity }),
});
