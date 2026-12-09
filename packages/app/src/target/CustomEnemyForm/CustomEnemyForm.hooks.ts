import { useState } from 'react';

import { numberOrNone } from '@/combat/combatFields';
import type { Unit } from '@/format/units';

import { draftProblem, type EnemyDraft, enemyOfDraft, NEW_ENEMY, scalingOf } from '../customEnemy';
import { factionOptions } from '../target';
import type { CustomEnemyFormProps } from './CustomEnemyForm';

type NumberKey = Exclude<keyof EnemyDraft, 'name' | 'faction'>;

/** Each number of the form: its label, unit and least value. */
const NUMBERS: readonly (readonly [NumberKey, string, Unit, number])[] = [
  ['baseLevel', 'Base level', 'count', 1],
  ['health', 'Health', 'count', 0],
  ['shields', 'Shields', 'count', 0],
  ['armor', 'Armor', 'count', 0],
  ['overguard', 'Overguard', 'count', 0],
  ['damageReduction', 'Damage reduction', 'percent', 0],
  ['head', 'Head', 'multiplier', 0],
  ['headcrit', 'Headcrit', 'multiplier', 1],
];

/** The draft, each field writing it, and Save, which says why it can't yet. */
export const useCustomEnemyForm = ({ library, gameVersion, onSave }: CustomEnemyFormProps) => {
  const [draft, setDraft] = useState(NEW_ENEMY);
  const problem = draftProblem(draft);
  return {
    name: {
      label: 'Name',
      value: draft.name,
      onChange: (name: string) => setDraft({ ...draft, name }),
    },
    faction: {
      label: 'Faction',
      options: factionOptions(library).map(({ id, label }) => ({ id, label })),
      value: draft.faction,
      onChange: (faction: string) => setDraft({ ...draft, faction }),
    },
    numbers: NUMBERS.map(([key, label, unit, minValue]) => ({
      label,
      unit,
      minValue,
      value: draft[key],
      onChange: numberOrNone((value = minValue) => setDraft({ ...draft, [key]: value })),
    })),
    save: {
      button: problem === undefined ? {} : { disabledReason: problem },
      handleSave: () => {
        if (problem !== undefined) return;
        const scalingProfile = scalingOf(library.enemies.values(), draft.faction);
        onSave(enemyOfDraft(draft, { gameVersion, scalingProfile }));
      },
    },
  };
};
