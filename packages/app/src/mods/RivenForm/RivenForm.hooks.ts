import { useState } from 'react';

import { type RivenDraft, rivenOfDraft, type StatDraft } from '../rivenDraft';
import type { RivenFormProps } from './RivenForm';
import { draftFieldsOf, outcomeOf, statFieldOf } from '../rivenFields';

export type { StatField } from '../rivenFields';

const EMPTY: RivenDraft = { name: '', rank: 8, stats: [{}, {}, {}, {}, {}] };

/** The draft and the weapon, every field's props, and the riven they make, or why not yet. */
export const useRivenForm = ({ weapons, defaultValue, onSave }: RivenFormProps) => {
  const [weaponId, setWeaponId] = useState(defaultValue?.weaponId ?? weapons[0]?.id ?? '');
  const [draft, setDraft] = useState(defaultValue?.draft ?? EMPTY);
  const weapon = weapons.find(({ id }) => id === weaponId);
  const made = weapon === undefined ? undefined : rivenOfDraft(draft, weapon);
  const change = (next: Partial<RivenDraft>) => {
    setDraft({ ...draft, ...next });
  };
  const changeStat = (index: number) => (stat: StatDraft) => {
    change({ stats: draft.stats.map((old, at) => (at === index ? stat : old)) });
  };
  return {
    weapon: { weapons, value: weaponId, onChange: setWeaponId },
    ...draftFieldsOf(draft, change),
    stats: draft.stats.map((stat, index) => statFieldOf(stat, index, changeStat(index))),
    ...outcomeOf(made, draft.rank),
    handleSave: () => {
      if (made?.ok === true) onSave(made.module, draft.rank);
    },
  };
};
