import { useId, useState } from 'react';

import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';

import { effortWords, targetWords } from '@/results/results';
import { armorField, clemRows, countsAsField } from '@/target/clem';
import { pickedOf, picksOf, withEnemy } from '@/target/picks';
import type { TargetPicks } from '@/target/target';

import type { TargetDialogProps } from './TargetDialog';

/** "Lancer · level 165 · Head 60% · 10 m", or what is still to pick. */
const summaryOf = (draft: Scenario, library: Library, isPicked: boolean) => {
  if (!isPicked) return 'Pick a target';
  const statusName = (id: string) => library.statuses.get(id)?.name ?? id;
  return [targetWords(draft, library), ...effortWords(draft, statusName)].join(' · ');
};

/**
 * The target being picked and set up, a draft of the scenario that Use this target hands on, and
 * Cancel drops.
 */
export const useTargetDialog = (props: TargetDialogProps) => {
  const { library, onOpenChange } = props;
  const [draft, setDraft] = useState(props.scenario);
  const [picks, setPicks] = useState(() => picksOf(props.scenario.enemy, library));
  const isPicked = pickedOf(picks) !== undefined;
  const context = { scenario: draft, library, onChange: setDraft };
  return {
    ids: { enemy: useId(), effort: useId() },
    columns: {
      library,
      picks,
      onChange: (next: TargetPicks) => {
        setPicks(next);
        const id = pickedOf(next);
        if (id !== undefined && id !== draft.enemy.id) setDraft(withEnemy(draft, id, library));
      },
    },
    clem:
      picks.kind === 'clem'
        ? {
            rows: clemRows(library, draft.enemy.id),
            armor: armorField(context),
            countsAs: countsAsField(context),
          }
        : undefined,
    setup: isPicked ? context : undefined,
    summary: summaryOf(draft, library, isPicked),
    handleCancel: () => {
      onOpenChange(false);
    },
    use: isPicked
      ? {
          onPress: () => {
            props.onChange(draft);
            onOpenChange(false);
          },
        }
      : { disabledReason: 'Pick an enemy first' },
  };
};
