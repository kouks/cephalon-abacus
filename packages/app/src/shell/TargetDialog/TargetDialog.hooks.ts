import { useState } from 'react';

import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';

import { layoutIn } from '@/engine/groups';
import { counted } from '@/format/attackWords';
import { enemyStateWords, targetWords } from '@/results/targetWords';
import { clemRows, countsAsField, layerFields } from '@/target/clem';
import type { EnemyContext } from '@/target/enemyFields';
import { formationName } from '@/target/formations';
import { formedIn, problemsOf } from '@/target/group';
import { missionOf } from '@/target/missions';
import { pickedOf, picksOf, withPicked } from '@/target/picks';
import { makeUpOf } from '@/target/roles';
import type { TargetPicks } from '@/target/target';
import { defined } from '@/ui/props';

import type { TargetDialogProps } from './TargetDialog';

/** The battle group being set up: what its steps show picked, what is wrong with it, and its layout once nothing is. */
const groupOf = (context: EnemyContext) => {
  const { scenario, library } = context;
  const group = formedIn(scenario);
  if (group === undefined) return undefined;
  const problems = problemsOf(group, library);
  const layout = problems.length > 0 ? undefined : layoutIn(group, scenario, library);
  const kinds = group.roster.length;
  return {
    context: { ...context, group },
    formation: `${formationName(group.formation)} · ${String(group.count)}`,
    roster: kinds === 0 ? undefined : counted(kinds, 'kind'),
    problems,
    ...defined({ layout }),
  };
};

type Draft = {
  readonly scenario: Scenario;
  readonly library: Library;
  readonly group: ReturnType<typeof groupOf>;
};

/**
 * "Lancer", "level 165", "Virus 4", or what is still to pick: where the shots go is the fight's. A
 * battle group's has its make-up after its formation: "2 Eximus", "5 heavy", "11 others", and leads
 * with the mission it still equals.
 */
const summaryOf = ({ scenario, library, group }: Draft, isPicked: boolean) => {
  if (!isPicked) return ['Pick a target'];
  const statusName = (id: string) => library.statuses.get(id)?.name ?? id;
  const words = targetWords(scenario, library).split(' · ');
  const makeUp = group?.layout === undefined ? [] : makeUpOf(group.layout);
  const mission = group === undefined ? undefined : missionOf(scenario);
  return [
    ...(mission === undefined ? [] : [mission.name]),
    ...words.toSpliced(2, 0, ...makeUp.map((role) => role.words)),
    ...enemyStateWords(scenario.enemy, statusName),
  ];
};

/** Clem's stats, the switches of its layers and the faction it counts as. */
const clemOf = (context: EnemyContext) => ({
  rows: clemRows(context.library, context.scenario.enemy.id),
  layers: layerFields(context),
  countsAs: countsAsField(context),
});

/** Why the target can't be used yet, and what the footer says of a group that can't fight. */
const stopsOf = (isPicked: boolean, problems: number) => {
  if (!isPicked) return { disabledReason: 'Pick an enemy first' };
  if (problems === 0) return {};
  return {
    toFix: `${counted(problems, 'thing')} to fix before this group can fight`,
    disabledReason: 'Fix the roster first',
  };
};

/**
 * The target being picked and set up, a draft of the scenario that Use this target hands on, and
 * Cancel drops.
 */
export const useTargetDialog = (props: TargetDialogProps) => {
  const { library, onOpenChange } = props;
  const [draft, setDraft] = useState(props.scenario);
  const [picks, setPicks] = useState(() => picksOf(props.scenario, library));
  const context = { scenario: draft, library, onChange: setDraft };
  const group = picks.kind === 'group' ? groupOf(context) : undefined;
  const isPicked = group !== undefined || pickedOf(picks) !== undefined;
  const { toFix, disabledReason } = stopsOf(isPicked, group?.problems.length ?? 0);
  return {
    columns: {
      library,
      picks,
      onChange: (next: TargetPicks) => {
        setPicks(next);
        setDraft(withPicked(draft, next, library));
      },
    },
    clem: picks.kind === 'clem' ? clemOf(context) : undefined,
    group,
    setup: isPicked ? context : undefined,
    summary: summaryOf({ scenario: draft, library, group }, isPicked),
    toFix,
    handleCancel: () => {
      onOpenChange(false);
    },
    use:
      disabledReason === undefined
        ? {
            onPress: () => {
              props.onChange(draft);
              onOpenChange(false);
            },
          }
        : { disabledReason },
  };
};
