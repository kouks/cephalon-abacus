import { RIVEN_LABELS } from '@abacus/data/riven/rivenLines';
import type { RivenResult } from '@abacus/data/riven/rivenOf';
import { polaritySchema } from '@abacus/data/schema/module';

import type { NumberFieldProps } from '@/ui/NumberField/NumberField';
import type { Option } from '@/ui/options';
import type { SelectProps } from '@/ui/Select/Select';

import {
  type RivenDraft,
  SPLICED_IDS,
  SPLICED_OPTIONS,
  STAT_IDS,
  STAT_OPTIONS,
  type StatDraft,
  unitOf,
} from './rivenDraft';

const NONE: Option = { id: 'none', label: 'None' };

/** A number field's value, where a cleared one is NaN. */
const numberOf = (value: number) => (Number.isNaN(value) ? undefined : value);

const capitalised = (word: string) => `${word.charAt(0).toUpperCase()}${word.slice(1)}`;

export const POLARITY_OPTIONS: readonly Option[] = [
  NONE,
  ...polaritySchema.options.map((id) => ({ id, label: capitalised(id) })),
];

const polarityOf = (id: string) => polaritySchema.safeParse(id).data;

/** The fields of the riven itself: its name, rank, drain and polarity. */
export const draftFieldsOf = (
  { name, rank, drain, polarity }: RivenDraft,
  change: (next: Partial<RivenDraft>) => void,
) => ({
  name: {
    label: 'Name',
    placeholder: 'Soma Critatis',
    value: name,
    onChange: (next: string) => change({ name: next }),
  },
  rank: {
    label: 'Rank',
    maxValue: 8,
    value: rank,
    onChange: (next: number) => change({ rank: numberOf(next) ?? rank }),
  },
  drain: {
    label: 'Drain',
    description: 'As its card shows it',
    ...(drain === undefined ? {} : { value: drain }),
    onChange: (next: number) => change({ drain: numberOf(next) }),
  },
  polarity: {
    label: 'Polarity',
    options: POLARITY_OPTIONS,
    value: polarity ?? 'none',
    onChange: (id: string) => change({ polarity: polarityOf(id) }),
  },
});

/** Its card where it makes a riven, else why not; and what the riven leaves out. */
export const outcomeOf = (made: RivenResult | undefined, rank: number) => {
  const problems = made === undefined ? ['Pick its weapon'] : made.ok ? [] : made.problems;
  const [problem] = problems;
  return {
    card: made?.ok === true ? { mod: made.module, rank } : undefined,
    problems,
    leftOut: made?.ok === true ? made.leftOut : [],
    save: problem === undefined ? {} : { disabledReason: problem },
  };
};

export type StatField = { readonly select: SelectProps; readonly value: NumberFieldProps };

/** A stat's two fields: which stat, from the four's list or the spliced traits', and its value. */
export const statFieldOf = (
  { stat, value }: StatDraft,
  index: number,
  onChange: (change: StatDraft) => void,
): StatField => {
  const isSpliced = index === 4;
  const label = isSpliced ? 'Spliced trait' : `Stat ${String(index + 1)}`;
  const [ids, options] = isSpliced ? [SPLICED_IDS, SPLICED_OPTIONS] : [STAT_IDS, STAT_OPTIONS];
  return {
    select: {
      label,
      options: [NONE, ...options],
      value: stat ?? 'none',
      onChange: (id) => {
        const picked = ids.find((known) => known === id);
        onChange(picked === undefined ? {} : { stat: picked });
      },
    },
    value: {
      label: stat === undefined ? `${label} value` : RIVEN_LABELS[stat],
      ...(stat === undefined
        ? { disabledReason: 'Pick a stat first' }
        : { unit: unitOf(stat), ...(value === undefined ? {} : { value }) }),
      onChange: (next) => {
        onChange({
          ...(stat === undefined ? {} : { stat }),
          ...(Number.isNaN(next) ? {} : { value: next }),
        });
      },
    },
  };
};
