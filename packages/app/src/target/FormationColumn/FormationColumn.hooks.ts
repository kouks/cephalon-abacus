import type { Formed } from '@abacus/data/schema/group';
import { MOST_IN_GROUP } from '@abacus/data/schema/group';

import { numberOrNone } from '@/combat/combatFields';

import { FORMATION_ROWS } from '../formations';
import { withGroup } from '../group';
import { MISSIONS, missionOf, withMission } from '../missions';
import type { FormationColumnProps } from './FormationColumn';

/** A mission to start from, the formation and the number of enemies, each writing the group. */
export const useFormationColumn = (props: FormationColumnProps) => {
  const { group, scenario, library, onChange } = props;
  const write = (patch: Partial<Formed>) =>
    onChange(withGroup(scenario, { ...group, ...patch }, library));
  return {
    mission: {
      label: 'Start from a mission',
      placeholder: 'Pick a mission',
      options: MISSIONS.map(({ id, name }) => ({ id, label: name })),
      value: missionOf(scenario)?.id ?? null,
      onChange: (id: string) => {
        const mission = MISSIONS.find((each) => each.id === id);
        if (mission !== undefined) onChange(withMission(scenario, mission, library));
      },
    },
    formation: {
      value: group.formation,
      onChange: (id: string) => {
        const row = FORMATION_ROWS.find((each) => each.id === id);
        if (row !== undefined) write({ formation: row.id });
      },
    },
    count: {
      label: 'Enemies',
      value: group.count,
      minValue: 1,
      maxValue: MOST_IN_GROUP,
      onChange: numberOrNone((count) => {
        if (count !== undefined) write({ count });
      }),
    },
  };
};
