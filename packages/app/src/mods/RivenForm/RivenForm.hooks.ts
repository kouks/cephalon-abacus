import { rivenKindOf } from '@abacus/data/riven/rivenReading';

import {
  cardOf,
  draftReadingOf,
  NEGATIVE_IDS,
  POSITIVE_IDS,
  type RivenDraft,
  type Side,
  signedOf,
  type StatDraft,
} from '../rivenDraft';
import { polarityFieldOf, statFieldOf } from '../rivenFields';
import { rangesOf } from '../rivenRanges';
import type { RivenFormProps } from './RivenForm';

export type { StatField, StatRolls } from '../rivenFields';

/** A stat as its side shows it, once it has a value. */
const signed = (side: Side & { readonly isNegative: boolean }) => (next: StatDraft) =>
  next.stat === undefined || next.value === undefined
    ? next
    : { ...next, value: signedOf(next.stat, next.value, side) };

type Change = RivenFormProps['onChange'];

/** The button that adds a third positive, or takes it away. */
const thirdOf = (draft: RivenDraft, onChange: Change) => {
  const hasThird = draft.positives.length > 2;
  return {
    label: hasThird ? 'Remove the third' : 'Add a third',
    icon: hasThird ? ('minus' as const) : ('plus' as const),
    onPress: () => {
      onChange({
        ...draft,
        positives: hasThird ? draft.positives.slice(0, 2) : [...draft.positives, {}],
      });
    },
  };
};

/** The button that adds a negative, under the positives', or takes it away, under it (ABA-370). */
const negativeButtonOf = (draft: RivenDraft, onChange: Change) => {
  const { negative, ...rest } = draft;
  const isAdded = negative !== undefined;
  return {
    label: isAdded ? 'Remove the negative' : 'Add a negative',
    icon: isAdded ? ('minus' as const) : ('plus' as const),
    onPress: () => {
      onChange(isAdded ? rest : { ...rest, negative: {} });
    },
  };
};

/** Every field's props, what each stat rolls, and its card as far as it goes. */
export const useRivenForm = ({ weapon, traits, value: draft, onChange }: RivenFormProps) => {
  const ranges = rangesOf(draft, weapon, traits);
  const kind = rivenKindOf(weapon);
  const positive = signed({ isNegative: false, kind, traits });
  const changePositive = (index: number) => (next: StatDraft) => {
    const positives = draft.positives.map((old, at) => (at === index ? positive(next) : old));
    onChange({ ...draft, positives });
  };
  const changeNegative = (next: StatDraft) => {
    onChange({ ...draft, negative: signed({ isNegative: true, kind, traits })(next) });
  };
  const { negative } = draft;
  const negativePlace = { label: 'Negative', ids: NEGATIVE_IDS };
  return {
    card: cardOf(draft, weapon, draftReadingOf(draft, weapon, traits)),
    positives: draft.positives.map((stat, index) =>
      statFieldOf(
        stat,
        { label: `Positive ${String(index + 1)}`, ids: POSITIVE_IDS, reading: ranges.get(index) },
        changePositive(index),
      ),
    ),
    negative:
      negative &&
      statFieldOf(
        negative,
        { ...negativePlace, reading: ranges.get(draft.positives.length) },
        changeNegative,
      ),
    negativeButton: negativeButtonOf(draft, onChange),
    polarity: polarityFieldOf(draft.polarity, (polarity) => {
      onChange({ ...draft, polarity });
    }),
    third: thirdOf(draft, onChange),
  };
};
