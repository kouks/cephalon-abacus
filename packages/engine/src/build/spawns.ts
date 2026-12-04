import type { Library } from '@abacus/data/load/library';
import type { DamageType } from '@abacus/data/schema/damageType';
import type { Weapon } from '@abacus/data/schema/weapon';

import type { Equipped } from './equip';
import type { CollectedSpawn, Warning } from './types';

/** An extra hit an attack's hits make, of one damage type, and the status it procs (BIBLE §13). */
export type Spawn = Omit<CollectedSpawn, 'damageType'> & {
  readonly damageType: DamageType;
  /** Absent: its type procs none. */
  readonly status?: string;
};

const choosesElement = ({ module }: Equipped) =>
  (module.spawns ?? []).some(({ damageType }) => damageType === 'chosen');

/**
 * The extra hits the equipped modules give, each at its module's rank, of the element the build
 * picked where it picks one (Resupply). A module that needs a pick and has none gives none.
 */
export const collectSpawns = (equipped: readonly Equipped[]) => ({
  spawns: equipped.flatMap(({ module, share, element }) =>
    (module.spawns ?? []).flatMap((spawn): readonly CollectedSpawn[] => {
      const damageType = spawn.damageType === 'chosen' ? element : spawn.damageType;
      if (damageType === undefined) return [];
      const source = { id: module.id, name: module.name };
      return [{ ...spawn, damageType, pct: spawn.pct * share, source }];
    }),
  ),
  warnings: equipped
    .filter((each) => each.element === undefined && choosesElement(each))
    .map(({ module }): Warning => ({ code: 'noElementChosen', moduleId: module.id })),
});

type Fitted = Pick<Weapon, 'class' | 'ammo'>;

const fits = ({ notOnBatteries }: CollectedSpawn, { ammo }: Fitted) =>
  notOnBatteries !== true || ammo?.reloadStyle !== 'battery';

const isDoubledOn = ({ doubledFor = [] }: CollectedSpawn, weapon: Fitted) =>
  doubledFor.some((each) => weapon.class.includes(each));

/**
 * The extra hits of an attack's hits on this weapon: doubled on the classes a spawn says, and none
 * on a battery weapon for one that says so (the wiki's Resupply page).
 * shortcut: a spawn of the hit's own types (Melee Duplicate) makes none yet, until ABA-34.
 */
export const spawnsOf = (
  spawns: readonly CollectedSpawn[],
  { damageTypes }: Pick<Library, 'damageTypes'>,
  weapon: Fitted,
): readonly Spawn[] =>
  spawns.flatMap((spawn) => {
    const { damageType } = spawn;
    if (damageType === 'weapon' || !fits(spawn, weapon)) return [];
    const pct = spawn.pct * (isDoubledOn(spawn, weapon) ? 2 : 1);
    const status = damageTypes.get(damageType)?.proc;
    return [{ ...spawn, damageType, pct, ...(status === undefined ? {} : { status }) }];
  });
