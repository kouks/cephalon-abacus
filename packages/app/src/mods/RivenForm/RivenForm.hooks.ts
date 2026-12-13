import { rivenKindOf } from '@abacus/data/riven/rivenReading';

import {
  cardOf,
  draftReadingOf,
  NEGATIVE_IDS,
  POSITIVE_IDS,
  type RivenDraft,
  rivenOfDraft,
  type Side,
  signedOf,
  type StatDraft,
} from '../rivenDraft';
import { outcomeOf, polarityFieldOf, statFieldOf } from '../rivenFields';
import type { RivenFormProps } from './RivenForm';

export type { StatField } from '../rivenFields';

/** A stat as its side shows it, once it has a value. */
const signed = (side: Side & { readonly isNegative: boolean }) => (next: StatDraft) =>
  next.stat === undefined || next.value === undefined
    ? next
    : { ...next, value: signedOf(next.stat, next.value, side) };

/** The button that adds a third positive, or takes it away. */
const thirdOf = (draft: RivenDraft, onChange: RivenFormProps['onChange']) => {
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

/** Every field's props, what its stats roll, its card as far as it goes, and what it leaves out. */
export const useRivenForm = ({ weapon, traits, value: draft, onChange }: RivenFormProps) => {
  const reading = draftReadingOf(draft, weapon, traits);
  const kind = rivenKindOf(weapon);
  const positive = signed({ isNegative: false, kind, traits });
  const changePositive = (index: number) => (next: StatDraft) => {
    const positives = draft.positives.map((old, at) => (at === index ? positive(next) : old));
    onChange({ ...draft, positives });
  };
  return {
    card: cardOf(draft, weapon, reading),
    ...outcomeOf(rivenOfDraft(draft, weapon, reading)),
    positives: draft.positives.map((stat, index) =>
      statFieldOf(
        stat,
        {
          label: `Positive ${String(index + 1)}`,
          ids: POSITIVE_IDS,
          reading: reading.stats.get(index),
        },
        changePositive(index),
      ),
    ),
    negative: statFieldOf(
      draft.negative,
      { label: 'Negative', ids: NEGATIVE_IDS, reading: reading.stats.get(draft.positives.length) },
      (next) => {
        onChange({ ...draft, negative: signed({ isNegative: true, kind, traits })(next) });
      },
    ),
    polarity: polarityFieldOf(draft.polarity, (polarity) => {
      onChange({ ...draft, polarity });
    }),
    third: thirdOf(draft, onChange),
  };
};
