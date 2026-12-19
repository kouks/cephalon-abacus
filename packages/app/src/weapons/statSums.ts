import type { Contribution, StatStep, StepPart } from '@abacus/engine';

import { readOf, typeName } from '@/breakdown/factors';
import { formatBonus, formatShare } from '@/format/numbers';

type Format = (value: number) => string;

/** A source, a note after it, and what it adds. */
export type SumRow = { readonly name: string; readonly note?: string; readonly amount: string };

/** Rows closed by a ruled line: the sum written out, and what it comes to. */
export type SumBlock = {
  readonly rows: readonly SumRow[];
  readonly sum: string;
  readonly result: string;
};

/** A stat's own format, and the one for the numbers on the way, where it rounds too much (a magazine). */
export type Units = { readonly format: Format; readonly between: Format };

type How = StatStep['how'];
type Scaled = NonNullable<StepPart['scaled']>;

const ofIt = ({ by }: Scaled, value: number) => `${formatShare(by)} of ${formatBonus(value / by)}`;

/** What a part counted other than itself says. */
const SCALED: Readonly<Record<Scaled['why'], (scaled: Scaled, value: number) => string>> = {
  bow: () => 'twice, on a bow',
  beams: ofIt,
  overload: ofIt,
  share: ofIt,
  spread: () => 'spread over the physical types',
};

const stacksOf = ({ conditional }: Contribution) =>
  conditional !== undefined && conditional.maxStacks > 1
    ? `${String(conditional.stacks)} of ${String(conditional.maxStacks)} stacks`
    : undefined;

const notesOf = ({ contribution, type, scaled, value }: StepPart) => [
  type && typeName(type),
  contribution && stacksOf(contribution),
  contribution && readOf(contribution),
  scaled && SCALED[scaled.why](scaled, value),
];

const nameOf = ({ contribution, origin }: StepPart) =>
  contribution?.source.name ?? (origin === 'progenitor' ? 'Valence bonus' : 'Innate');

const signed = (format: Format) => (value: number) =>
  value < 0 ? format(value) : `+${format(value)}`;

/** A flat bonus is in the stat's unit, one that sets it its value; the rest add a share. */
const amountOf = (how: How, between: Format): Format => {
  if (how === 'add') return signed(between);
  return how === 'set' ? between : formatBonus;
};

const rowOf = (how: How, between: Format) => (part: StepPart) => {
  const notes = notesOf(part).filter((note) => note !== undefined && note !== '');
  return {
    name: nameOf(part),
    ...(notes.length > 0 && { note: notes.join(', ') }),
    amount: amountOf(how, between)(part.value),
  };
};

const total = (parts: readonly StepPart[]) => parts.reduce((sum, { value }) => sum + value, 0);
const sign = (value: number) => (value < 0 ? '-' : '+');
const onePlus = (value: number) => `(1 ${sign(value)} ${formatShare(Math.abs(value))})`;

/** Each step's sum written out, from the number it starts at. */
const SUMS: Readonly<Record<How, (step: StatStep, f: Format) => string>> = {
  stack: ({ from, parts }, f) => `${f(from)} × ${onePlus(total(parts))}`,
  each: ({ from, parts }, f) => [f(from), ...parts.map(({ value }) => onePlus(value))].join(' × '),
  add: ({ from, parts }, f) => `${f(from)} ${sign(total(parts))} ${f(Math.abs(total(parts)))}`,
  set: ({ from }, f) => `In place of ${f(from)}`,
  divide: ({ from, by = 1 }, f) => `${f(from)} ÷ ${onePlus(by - 1)}`,
  share: ({ from, parts }, f) => `${f(from)} × ${formatShare(total(parts))}`,
  invert: ({ from }) => `1 ÷ ${formatShare(from)} a second`,
  cast: () => 'Refilled by a cast',
  cost: ({ from, by = 1 }) => `100% - (100% - ${formatShare(from)}) × ${formatShare(by)}`,
  atMost: ({ from }, f) => `${f(from)}, at most`,
  atLeast: ({ from }, f) => `${f(from)}, at least`,
  round: ({ from }, f) => `${f(from)}, in whole rounds`,
  headcrit: ({ from }, f) => `${f(from)}, on the head`,
};

/** The row the sums open with: the stat's base, an element's modded base, or none for a rate. */
const openingOf = ({ how, from }: StatStep, between: Format): readonly SumRow[] => {
  if (how === 'invert') return [];
  return [{ name: how === 'share' ? 'Modded base damage' : 'Base', amount: between(from) }];
};

/**
 * A stat's steps as blocks of sums, base first, the last coming to its value as its row shows it
 * (ABA-583): the engine's steps, only formatted.
 */
export const sumsOf = (steps: readonly StatStep[], { format, between }: Units) =>
  steps.map((step, index): SumBlock => {
    const rows = step.parts.map(rowOf(step.how, between));
    return {
      rows: index === 0 ? [...openingOf(step, between), ...rows] : rows,
      sum: SUMS[step.how](step, between),
      result: (index === steps.length - 1 ? format : between)(step.value),
    };
  });
