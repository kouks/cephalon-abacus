/**
 * A riven's stats from the text OCR reads off its card (ABA-110): each line a number and a stat's
 * label, "+136.7% Critical Chance", "x1.46 Damage to Grineer", "-2.7m Range". Each label is the
 * closest stat's, since OCR misreads a letter or two; a line with a number that names no stat is
 * left out, and said. A label that wraps is read with the line after it.
 */
import { RIVEN_LABELS } from '@abacus/data/riven/rivenLines';
import type { RivenStatId } from '@abacus/data/riven/rivenStats';

import { closest } from '@/ocr/closest';

import { fieldValueOf, SPLICED_IDS, STAT_IDS, type StatDraft } from './rivenDraft';

const LINE =
  /^(?<sign>[+\-−–]?)\s*(?<times>[x×])?\s*(?<number>\d+(?:[.,]\d+)?)\s*[%ms]?\s+(?<label>\S.*)$/iu;

const STATS = [...STAT_IDS, ...SPLICED_IDS].map((id) => ({ id, name: RIVEN_LABELS[id] }));

/** The four stats' places, then the spliced trait's, as the form has them. */
const PLACES = 5;

type Read = { readonly stat: RivenStatId; readonly value: number };

const shownIn = ({ sign = '', number = '0' }: Record<string, string | undefined>) =>
  (/[-−–]/u.test(sign) ? -1 : 1) * Number(number.replace(',', '.'));

/** A line's stat and value, its label maybe wrapping to the next line; undefined where it names none. */
const statIn = (line: string, next: string | undefined): Read | undefined => {
  const groups = LINE.exec(line.trim())?.groups;
  if (groups === undefined) return undefined;
  const label = groups['label'] ?? '';
  const found =
    closest(label, STATS) ?? (next === undefined ? undefined : closest(`${label} ${next}`, STATS));
  if (found === undefined) return undefined;
  return { stat: found.item.id, value: fieldValueOf(found.item.id, shownIn(groups)) };
};

/** Each stat in its place: the spliced trait last, the rest in the card's order. */
const placed = (reads: readonly Read[]): readonly StatDraft[] => {
  const spliced = reads.find(({ stat }) => SPLICED_IDS.includes(stat));
  const rest = reads.filter((read) => read !== spliced).slice(0, PLACES - 1);
  return Array.from({ length: PLACES }, (_, at) =>
    at === PLACES - 1 ? (spliced ?? {}) : (rest[at] ?? {}),
  );
};

export type ReadRiven = {
  readonly stats: readonly StatDraft[];
  /** How many stats it read. */
  readonly count: number;
  /** Lines with a number that name no stat. */
  readonly unread: readonly string[];
};

/** The stats a card's text names, in the form's places, and the lines it couldn't match. */
export const rivenStatsIn = (text: string): ReadRiven => {
  const lines = text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '');
  const reads = lines.map((line, at) => ({ line, read: statIn(line, lines[at + 1]) }));
  const found = reads.flatMap(({ read }) => (read === undefined ? [] : [read]));
  const unread = reads.flatMap(({ line, read }) =>
    read === undefined && LINE.test(line) ? [line] : [],
  );
  return { stats: placed(found), count: found.length, unread };
};
