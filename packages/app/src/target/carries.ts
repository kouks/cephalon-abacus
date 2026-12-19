import type { Enemy } from '@abacus/data/schema/enemy';
import type { Module } from '@abacus/data/schema/module';

/** Whether an enemy can carry a mission modifier, by the flags the modifier asks for (ABA-246). */
export const carries = (enemy: Enemy | undefined, { enemies }: Module) => {
  const has = (flag: NonNullable<Enemy['flags']>[number]) => enemy?.flags?.includes(flag) === true;
  return (enemies?.with ?? []).every(has) && !(enemies?.without ?? []).some(has);
};
