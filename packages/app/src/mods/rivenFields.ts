import { RIVEN_LABELS } from '@abacus/data/riven/rivenLines';
import type { RivenResult } from '@abacus/data/riven/rivenOf';
import type { StatReading } from '@abacus/data/riven/rivenReading';
import type { RivenRange } from '@abacus/data/riven/rivenRolls';
import type { RivenStatId } from '@abacus/data/riven/rivenStats';
import { type Polarity, polaritySchema } from '@abacus/data/schema/module';

import { formatUnit } from '@/format/units';
import type { NumberFieldProps } from '@/ui/NumberField/NumberField';
import type { Option } from '@/ui/options';
import type { SelectProps } from '@/ui/Select/Select';

import { polarityOption } from './polarityOptions';
import { fieldValueOf, shownOf, type StatDraft, unitOf } from './rivenDraft';

const NONE: Option = { id: 'none', label: 'None' };

export const POLARITY_OPTIONS: readonly Option[] = [
  NONE,
  ...polaritySchema.options.map(polarityOption),
];

/** The riven's polarity, as its card shows it. */
export const polarityFieldOf = (
  polarity: Polarity | undefined,
  onChange: (polarity: Polarity | undefined) => void,
): SelectProps => ({
  label: 'Polarity',
  options: POLARITY_OPTIONS,
  value: polarity ?? 'none',
  onChange: (id) => {
    onChange(polaritySchema.safeParse(id).data);
  },
});

/** What the riven leaves out, and why it can't be saved yet, if it can't. */
export const outcomeOf = (made: RivenResult) => {
  const problems = made.ok ? [] : made.problems;
  const [problem] = problems;
  return {
    problems,
    leftOut: made.ok ? made.leftOut : [],
    save: problem === undefined ? {} : { disabledReason: problem },
  };
};

/** The game rounds what it shows: a value typed as shown is never further out than this. */
const ROUNDING = 1e-6;

/** What a stat rolls, as its card shows values: "It rolls -58.8% to -48.1%". */
const rollsText = (stat: RivenStatId, { least, most }: RivenRange) => {
  const [low, high] = [least, most].map((end) => formatUnit(fieldValueOf(stat, end), unitOf(stat)));
  return `It rolls ${low ?? ''} to ${high ?? ''}`;
};

/** What a stat rolls, under its field, or that its value is outside it (ABA-352). */
const rangeNotesOf = (stat: RivenStatId, value: number | undefined, reading?: StatReading) => {
  const range = reading?.range;
  if (reading === undefined || range === undefined) return {};
  const rolls = rollsText(stat, range);
  const shown = value === undefined ? undefined : shownOf(stat, value);
  const isOut =
    shown !== undefined && (shown < range.least - ROUNDING || shown > range.most + ROUNDING);
  return isOut ? { errorMessage: `Out of range. ${rolls}` } : { description: rolls };
};

export type StatField = { readonly select: SelectProps; readonly value: NumberFieldProps };

type Place = {
  /** Its name to screen readers: "Positive 2". The fieldset around it says the rest. */
  readonly label: string;
  /** The stats it may be. */
  readonly ids: readonly RivenStatId[];
  readonly reading?: StatReading | undefined;
};

/** A stat's two fields, labelled for screen readers alone: which stat, and its value. */
export const statFieldOf = (
  { stat, value }: StatDraft,
  { label, ids, reading }: Place,
  onChange: (change: StatDraft) => void,
): StatField => ({
  select: {
    label,
    isLabelHidden: true,
    options: [NONE, ...ids.map((id) => ({ id, label: RIVEN_LABELS[id] }))],
    value: stat ?? 'none',
    onChange: (id) => {
      const picked = ids.find((known) => known === id);
      onChange(
        picked === undefined ? {} : { stat: picked, ...(value === undefined ? {} : { value }) },
      );
    },
  },
  value: {
    label: stat === undefined ? `${label} value` : RIVEN_LABELS[stat],
    isLabelHidden: true,
    ...(stat === undefined
      ? { disabledReason: 'Pick a stat first' }
      : {
          unit: unitOf(stat),
          ...(value === undefined ? {} : { value }),
          ...rangeNotesOf(stat, value, reading),
        }),
    onChange: (next) => {
      onChange({
        ...(stat === undefined ? {} : { stat }),
        ...(Number.isNaN(next) ? {} : { value: next }),
      });
    },
  },
});
