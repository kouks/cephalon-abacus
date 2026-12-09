import type { Enemy } from '@abacus/data/schema/enemy';
import type { Scenario } from '@abacus/data/schema/scenario';

import { withScenario } from '@/combat/combat';
import { numberOrNone } from '@/combat/combatFields';

import type { EnemyContext } from './enemyFields';

const nameOf = (id: string) => `${id[0]?.toUpperCase() ?? ''}${id.slice(1).replaceAll('-', ' ')}`;

/** The parts a headshot can hit: the body, and a head, a mouth, a backpack. */
const partsOf = (enemy: Enemy | undefined) => (enemy?.bodyParts ?? []).map(({ id }) => id);

/** The aim with its part and misses: none for the first part, and none for a miss of 0. */
const withAim = (scenario: Scenario, weakPoint: string | undefined, missBy: number): Scenario => {
  const { head, body } = scenario.aim;
  const aim = {
    head,
    body,
    ...(weakPoint !== undefined && { weakPoint }),
    ...(missBy > 0 && { missBy }),
  };
  return withScenario(scenario, { aim });
};

/**
 * Which part the head's share hits: the engine's `head` where none is named, or the body where the
 * enemy has no head (a Charger's weak point is its mouth). Only where the enemy has another part.
 */
const partField = ({ scenario, library, onChange }: EnemyContext) => {
  const parts = partsOf(library.enemies.get(scenario.enemy.id));
  if (parts.every((id) => id === 'body' || id === 'head')) return undefined;
  return {
    label: 'Headshots hit',
    options: parts.map((id) => ({ id, label: nameOf(id) })),
    value: scenario.aim.weakPoint ?? (parts.includes('head') ? 'head' : 'body'),
    onChange: (id: string) =>
      onChange(withAim(scenario, id === 'head' ? undefined : id, scenario.aim.missBy ?? 0)),
  };
};

/** Where the build's shots go: how many on the head, which part that is, misses and distance. */
export const effortFields = ({ scenario, library, onChange }: EnemyContext) => {
  return {
    head: {
      label: 'Headshots',
      unit: 'percent' as const,
      value: scenario.aim.head,
      minValue: 0,
      maxValue: 1,
      step: 0.05,
      onChange: numberOrNone((head = 0) => {
        onChange(withScenario(scenario, { aim: { ...scenario.aim, head, body: 1 - head } }));
      }),
    },
    part: partField({ scenario, library, onChange }),
    missBy: {
      label: 'Misses by',
      unit: 'metre' as const,
      value: scenario.aim.missBy ?? 0,
      minValue: 0,
      onChange: numberOrNone((missBy = 0) => {
        onChange(withAim(scenario, scenario.aim.weakPoint, missBy));
      }),
    },
    distance: {
      label: 'Distance',
      unit: 'metre' as const,
      value: scenario.distance,
      minValue: 0,
      onChange: numberOrNone((distance = 0) => onChange(withScenario(scenario, { distance }))),
    },
  };
};
