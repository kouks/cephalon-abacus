import { RIVEN_LABELS } from '@abacus/data/riven/rivenLines';
import type { RivenResult } from '@abacus/data/riven/rivenOf';
import type { StatReading } from '@abacus/data/riven/rivenReading';
import type { RivenRange } from '@abacus/data/riven/rivenRolls';
import type { RivenStatId } from '@abacus/data/riven/rivenStats';
import { polaritySchema } from '@abacus/data/schema/module';

import { formatUnit } from '@/format/units';
import type { NumberFieldProps } from '@/ui/NumberField/NumberField';
import type { Option } from '@/ui/options';
import type { SelectProps } from '@/ui/Select/Select';

import {
  fieldValueOf,
  type RivenDraft,
  shownOf,
  SPLICED_IDS,
  SPLICED_OPTIONS,
  STAT_IDS,
  STAT_OPTIONS,
  type StatDraft,
  unitOf,
} from './rivenDraft';
import { polarityOption } from './polarityOptions';

const NONE: Option = { id: 'none', label: 'None' };

/** A number field's value, where a cleared one is NaN. */
const numberOf = (value: number) => (Number.isNaN(value) ? undefined : value);

export const POLARITY_OPTIONS: readonly Option[] = [
  NONE,
  ...polaritySchema.options.map(polarityOption),
];

const polarityOf = (id: string) => polaritySchema.safeParse(id).data;

/** The fields of the riven itself: its name, which its rolls give unless typed, rank and so on. */
export const draftFieldsOf = (
  { name, rank, drain, polarity }: RivenDraft,
  change: (next: Partial<RivenDraft>) => void,
  rolled: string | undefined,
) => ({
  name: {
    label: 'Name',
    placeholder: rolled ?? 'From its stats',
    description: 'Its stats name it, as the game does, unless you do',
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
export const outcomeOf = (made: RivenResult, rank: number) => {
  const problems = made.ok ? [] : made.problems;
  const [problem] = problems;
  return {
    card: made.ok ? { mod: made.module, rank } : undefined,
    problems,
    leftOut: made.ok ? made.leftOut : [],
    save: problem === undefined ? {} : { disabledReason: problem },
  };
};

/** The game rounds what it shows: a value typed as shown is never further out than this. */
const ROUNDING = 1e-6;

/** What a stat rolls, as its field shows values: "It rolls 160.4% to 196%". */
const rollsText = (stat: RivenStatId, isCurse: boolean, { least, most }: RivenRange) => {
  const [low, high] = [least, most].map((end) => formatUnit(fieldValueOf(stat, end), unitOf(stat)));
  return `${isCurse ? 'A negative: it' : 'It'} rolls ${low ?? ''} to ${high ?? ''}`;
};

/** What a stat rolls, under its field, or that its value is outside it (ABA-352). */
const rangeNotesOf = (stat: RivenStatId, value: number | undefined, reading?: StatReading) => {
  const range = reading?.range;
  if (reading === undefined || range === undefined) return {};
  const rolls = rollsText(stat, reading.isCurse, range);
  const shown = value === undefined ? undefined : shownOf(stat, value);
  const isOut =
    shown !== undefined && (shown < range.least - ROUNDING || shown > range.most + ROUNDING);
  return isOut ? { errorMessage: `Out of range. ${rolls}` } : { description: rolls };
};

export type StatField = { readonly select: SelectProps; readonly value: NumberFieldProps };

/** A stat's two fields: which stat, from the four's list or the spliced traits', and its value. */
export const statFieldOf = (
  { stat, value }: StatDraft,
  { index, reading }: { readonly index: number; readonly reading?: StatReading | undefined },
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
  };
};
