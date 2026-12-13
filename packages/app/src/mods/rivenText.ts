/**
 * A riven's stats from the text OCR reads off its card (ABA-110): each line a number and a stat's
 * label, "+136.7% Critical Chance", "x1.46 Damage to Grineer", "-2.7m Range". Each label is the
 * closest stat's, since OCR misreads a letter or two; a line with a number that names no stat is
 * left out, and said. A label that wraps is read with the line after it, and words OCR found
 * around a stat (the card's art, other text on the screen) are dropped.
 */
import { RIVEN_LABELS } from '@abacus/data/riven/rivenLines';
import type { RivenStatId } from '@abacus/data/riven/rivenStats';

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

/** A number and the words after it, anywhere in a line: OCR puts noise either side. */
const STAT =
  /(?<sign>[+\-−–]?)\s*(?<times>[x×])?\s*(?<number>\d+(?:[.,]\d+)?)\s*[%ms]?\s+(?<label>\p{L}.*)$/iu;

const STATS = POSITIVE_IDS.map((id) => ({ id, name: RIVEN_LABELS[id] }));

type Read = { readonly stat: RivenStatId; readonly value: number };

const shownIn = ({ sign = '', number = '0' }: Record<string, string | undefined>) =>
  (/[-−–]/u.test(sign) ? -1 : 1) * Number(number.replace(',', '.'));

/** The label's stat: all its words, then wrapped onto the next line, then fewer words. */
const statOf = (label: string, next: string | undefined) => {
  const words = label.split(/\s+/u);
  const tries = [
    label,
    ...(next === undefined ? [] : [`${label} ${next}`]),
    ...words.slice(0, -1).map((_, at) => words.slice(0, words.length - 1 - at).join(' ')),
  ];
  for (const each of tries) {
    const found = closest(each, STATS);
    if (found !== undefined) return found.item.id;
  }
  return undefined;
};

/** A line's stat and value; undefined where it names none. */
const statIn = (line: string, next: string | undefined): Read | undefined => {
  const groups = STAT.exec(line)?.groups;
  const stat = groups === undefined ? undefined : statOf(groups['label'] ?? '', next);
  if (groups === undefined || stat === undefined) return undefined;
  return { stat, value: fieldValueOf(stat, shownIn(groups)) };
};

export type ReadRiven = {
  /** Each stat read, in the card's order, signed as it shows it. */
  readonly stats: readonly Read[];
  /** Lines with a number that name no stat. */
  readonly unread: readonly string[];
};

/** The stats a card's text names, and the lines it couldn't match. */
export const rivenStatsIn = (text: string): ReadRiven => {
  const lines = text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '');
  const reads = lines.map((line, at) => ({ line, read: statIn(line, lines[at + 1]) }));
  const found = reads.flatMap(({ read }) => (read === undefined ? [] : [read]));
  const stats = found.filter(
    ({ stat }, at) => found.findIndex((read) => read.stat === stat) === at,
  );
  const unread = reads.flatMap(({ line, read }) =>
    read === undefined && STAT.test(line) ? [line] : [],
  );
  return { stats, unread };
};

/** The stats read, as the form takes them: up to three positives, then the first negative. */
export const draftOfRead = (stats: readonly Read[], side: Side): RivenDraft => {
  const isNegative = ({ stat, value }: Read) =>
    NEGATIVE_IDS.includes(stat) && isNegativeOf(stat, value, side);
  const positives: StatDraft[] = stats.filter((read) => !isNegative(read)).slice(0, 3);
  while (positives.length < 2) positives.push({});
  return { positives, negative: stats.find(isNegative) ?? {} };
};
