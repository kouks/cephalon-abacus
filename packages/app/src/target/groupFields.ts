import type { Formed } from '@abacus/data/schema/group';

import { numberOrNone } from '@/combat/combatFields';

import { effortFields } from './effortFields';
import { levelField } from './enemyFields';
import { type GroupContext, withGroup } from './group';

/** Density targeting's radius when it is picked, in metres. */
const RADIUS = 5;
/** Seconds to the next target where the group doesn't say, the engine's own (BIBLE §18). */
const RETARGET = 0.5;

const RULES = [
  {
    id: 'value',
    label: 'Value',
    words:
      'Eximus, then heavy units, then the rest, nearest first. Each is finished before the next.',
  },
  {
    id: 'density',
    label: 'Density',
    words: 'The enemy with the most others within the radius. Each is finished before the next.',
  },
] as const;

const writeTo =
  ({ group, scenario, library, onChange }: GroupContext) =>
  (patch: Partial<Formed>) =>
    onChange(withGroup(scenario, { ...group, ...patch }, library));

/** How near the others count for density targeting; value has none. */
const radiusField = (context: GroupContext) => {
  const { targeting } = context.group;
  if (targeting.rule !== 'density') return undefined;
  return {
    label: 'Radius',
    unit: 'metre' as const,
    value: targeting.radius,
    minValue: 0.5,
    onChange: numberOrNone((radius) => {
      if (radius !== undefined) writeTo(context)({ targeting: { rule: 'density', radius } });
    }),
  };
};

/** How far off the group stands: none for a melee weapon, which moves to each target (ABA-620). */
const distanceField = (context: GroupContext) => {
  const { scenario, library } = context;
  const isMelee = library.weapons.get(scenario.build.weaponId)?.melee !== undefined;
  return isMelee ? undefined : effortFields(context).distance;
};

/** What a whole group shares: its level, how far off it stands, and how the next target is picked. */
export const groupFields = (context: GroupContext) => {
  const { group } = context;
  const { targeting } = group;
  const write = writeTo(context);
  return {
    level: levelField(context),
    distance: distanceField(context),
    targeting: {
      label: 'Targeting',
      options: RULES,
      value: targeting.rule,
      onChange: (id: string) =>
        write({
          targeting: id === 'density' ? { rule: 'density', radius: RADIUS } : { rule: 'value' },
        }),
    },
    rule: RULES.find(({ id }) => id === targeting.rule)?.words,
    retarget: {
      label: 'Retarget time',
      description: 'From a kill to the first hit on the next target',
      unit: 'second' as const,
      value: group.retarget ?? RETARGET,
      minValue: 0,
      onChange: numberOrNone((retarget) => {
        if (retarget !== undefined) write({ retarget });
      }),
    },
    radius: radiusField(context),
  };
};
