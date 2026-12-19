import type { Enemy } from '@/schema/enemy';
import type { Module } from '@/schema/module';
import type { Scenario } from '@/schema/scenario';

import type { Library } from './library';

/** Whether an enemy can carry a mission modifier, by the flags the modifier asks for (ABA-246). */
export const carries = (enemy: Enemy | undefined, { enemies }: Module) => {
  const has = (flag: NonNullable<Enemy['flags']>[number]) => enemy?.flags?.includes(flag) === true;
  return (enemies?.with ?? []).every(has) && !(enemies?.without ?? []).some(has);
};

type Carrier = Pick<Scenario['enemy'], 'id' | 'modifiers'>;

/** The modifiers the enemy can carry, and any the library lacks, which are warned of. */
export const carriedBy = ({ id, modifiers }: Carrier, { enemies, modules }: Library) =>
  modifiers.filter(({ moduleId }) => {
    const modifier = modules.get(moduleId);
    return modifier === undefined || carries(enemies.get(id), modifier);
  });
