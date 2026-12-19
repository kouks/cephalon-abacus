import type { Formed } from '@abacus/data/schema/group';
import { MOST_IN_GROUP } from '@abacus/data/schema/group';

import { numberOrNone } from '@/combat/combatFields';

import { FORMATION_ROWS } from '../formations';
import { withGroup } from '../group';
import type { FormationColumnProps } from './FormationColumn';

/** The formation and the number of enemies, each writing the group. */
export const useFormationColumn = (props: FormationColumnProps) => {
  const { group, scenario, library, onChange } = props;
  const write = (patch: Partial<Formed>) =>
    onChange(withGroup(scenario, { ...group, ...patch }, library));
  return {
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
