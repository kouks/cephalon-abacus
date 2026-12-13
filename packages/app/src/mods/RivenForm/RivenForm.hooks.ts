import { useState } from 'react';

import { draftReadingOf, type RivenDraft, rivenOfDraft, type StatDraft } from '../rivenDraft';
import type { RivenFormProps } from './RivenForm';
import { draftFieldsOf, outcomeOf, statFieldOf } from '../rivenFields';

export type { StatField } from '../rivenFields';

const EMPTY: RivenDraft = { name: '', rank: 8, stats: [{}, {}, {}, {}, {}] };

/** The draft, every field's props, what its stats roll, and the riven they make, or why not yet. */
export const useRivenForm = ({ weapon, traits, defaultValue, onSave }: RivenFormProps) => {
  const [draft, setDraft] = useState(defaultValue ?? EMPTY);
  const reading = draftReadingOf(draft, weapon, traits);
  const made = rivenOfDraft(draft, weapon, reading);
  const change = (next: Partial<RivenDraft>) => {
    setDraft({ ...draft, ...next });
  };
  const changeStat = (index: number) => (stat: StatDraft) => {
    change({ stats: draft.stats.map((old, at) => (at === index ? stat : old)) });
  };
  return {
    ...draftFieldsOf(draft, change, made.ok ? made.module.name : undefined),
    stats: draft.stats.map((stat, index) =>
      statFieldOf(stat, { index, reading: reading.stats.get(index) }, changeStat(index)),
    ),
    ...outcomeOf(made, draft.rank),
    handleSave: () => {
      if (made.ok) onSave(made.module, draft.rank);
    },
  };
};
