import { RIVEN_LABELS } from '@abacus/data/riven/rivenLines';
import type { RivenResult } from '@abacus/data/riven/rivenOf';
import type { StatReading } from '@abacus/data/riven/rivenReading';
import { RIVEN_STATS, type RivenStatId } from '@abacus/data/riven/rivenStats';
import { type Polarity, polaritySchema } from '@abacus/data/schema/module';

import { formatUnit } from '@/format/units';
import type { ComboBoxProps } from '@/ui/ComboBox/ComboBox';
import type { NumberFieldProps } from '@/ui/NumberField/NumberField';
import type { Option } from '@/ui/options';
import type { SelectProps } from '@/ui/Select/Select';

import { polarityOption } from './polarityOptions';
import { fieldValueOf, shownOf, type StatDraft, unitOf } from './rivenDraft';

export const POLARITY_OPTIONS: readonly Option[] = [
  { id: 'none', label: 'No polarity' },
  ...polaritySchema.options.map(polarityOption),
];

/** The riven's polarity, as its card shows it, under the card (ABA-370). */
export const polarityFieldOf = (
  polarity: Polarity | undefined,
  onChange: (polarity: Polarity | undefined) => void,
): SelectProps => ({
  label: 'Polarity',
  isLabelHidden: true,
  options: POLARITY_OPTIONS,
  value: polarity ?? 'none',
  onChange: (id) => {
    onChange(polaritySchema.safeParse(id).data);
  },
});

/** Why the riven can't be saved yet, as its save button's reason, if it can't. */
export const saveOf = (made: RivenResult) => {
  const problem = made.ok ? undefined : made.problems[0];
  return problem === undefined ? {} : { disabledReason: problem };
};

/** The game rounds what it shows: a value typed as shown is never further out than this. */
const ROUNDING = 1e-6;

/** What a stat rolls, beside its value, in its field's units (ABA-370). */
export type StatRolls = {
  /** "Multishot, where it rolls". */
  readonly name: string;
  readonly least: number;
  readonly most: number;
  readonly leastText: string;
  readonly mostText: string;
  /** "121.2% to 148.1%". */
  readonly range: string;
  readonly value?: number;
  readonly valueText?: string;
  readonly isOut: boolean;
};

const rollsOf = (stat: RivenStatId, value: number | undefined, reading?: StatReading) => {
  const range = reading?.range;
  if (range === undefined) return undefined;
  const text = (at: number) => formatUnit(at, unitOf(stat));
  const ends = [range.least, range.most].map((end) => fieldValueOf(stat, end));
  const [least, most] = [Math.min(...ends), Math.max(...ends)];
  const shown = value === undefined ? undefined : shownOf(stat, value);
  const isOut =
    shown !== undefined && (shown < range.least - ROUNDING || shown > range.most + ROUNDING);
  const rolls: StatRolls = {
    name: `${RIVEN_LABELS[stat]}, where it rolls`,
    ...{ least, most, leastText: text(least), mostText: text(most), isOut },
    range: `${text(least)} to ${text(most)}`,
  };
  return value === undefined ? rolls : { ...rolls, value, valueText: text(value) };
};

export type StatField = {
  readonly select: ComboBoxProps;
  /** Its value, once a stat is picked. */
  readonly value?: NumberFieldProps;
  /** What the stat rolls, once the riven's kind and counts say. */
  readonly rolls?: StatRolls;
};

type Place = {
  /** Its name to screen readers: "Positive 2". The fieldset around it says the rest. */
  readonly label: string;
  /** The stats it may be. */
  readonly ids: readonly RivenStatId[];
  readonly reading?: StatReading | undefined;
};

/** A picked stat's value, its range as its description, and whether it is out of it. */
const valueFieldOf = (
  { stat, value }: StatDraft & { readonly stat: RivenStatId },
  rolls: StatRolls | undefined,
  onChange: (change: StatDraft) => void,
): NumberFieldProps => ({
  label: RIVEN_LABELS[stat],
  isLabelHidden: true,
  areNotesHidden: true,
  unit: unitOf(stat),
  ...(value === undefined ? {} : { value }),
  ...(rolls === undefined ? {} : { description: rolls.range }),
  ...(rolls?.isOut === true ? { errorMessage: 'Out of range' } : {}),
  onChange: (next) => {
    onChange({ stat, ...(Number.isNaN(next) ? {} : { value: next }) });
  },
});

const isSpliced = (id: RivenStatId) => RIVEN_STATS[id].spliced === true;

/** Its stats by name, under Base and Spliced where it has both: a negative has none spliced. */
const statOptionsOf = (ids: readonly RivenStatId[]) => {
  const sectioned = ids.some(isSpliced);
  return ids.map((id) => ({
    id,
    label: RIVEN_LABELS[id],
    ...(sectioned && { section: isSpliced(id) ? 'Spliced' : 'Base' }),
  }));
};

/**
 * A stat's field, found by typing (ABA-499), its value once picked, and what it rolls, labelled
 * for screen readers alone.
 */
export const statFieldOf = (
  { stat, value }: StatDraft,
  { label, ids, reading }: Place,
  onChange: (change: StatDraft) => void,
): StatField => {
  const select: ComboBoxProps = {
    label,
    isLabelHidden: true,
    placeholder: 'Pick a stat',
    options: statOptionsOf(ids),
    value: stat ?? null,
    onChange: (id) => {
      const picked = ids.find((known) => known === id);
      if (picked !== undefined)
        onChange({ stat: picked, ...(value === undefined ? {} : { value }) });
    },
  };
  if (stat === undefined) return { select };
  const rolls = rollsOf(stat, value, reading);
  return {
    select,
    value: valueFieldOf({ stat, ...(value === undefined ? {} : { value }) }, rolls, onChange),
    ...(rolls === undefined ? {} : { rolls }),
  };
};
