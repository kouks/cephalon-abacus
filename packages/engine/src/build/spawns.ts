import type { Library } from '@abacus/data/load/library';
import type { DamageType } from '@abacus/data/schema/damageType';
import type { SpawnInstance } from '@abacus/data/schema/effect';
import type { Proc } from '@abacus/data/schema/status';
import type { Weapon } from '@abacus/data/schema/weapon';

import type { Equipped } from './equip';
import type { CollectedSpawn, Warning } from './types';

/**
 * An extra hit an attack's hits make, of one damage type and the status it procs, or a copy of the
 * hit (BIBLE §13).
 */
export type Spawn = Omit<CollectedSpawn, 'damageType'> & {
  readonly damageType: DamageType | 'weapon';
  /** Absent: its type procs none, or it is a copy. */
  readonly status?: string;
  /** A hit makes one for each proc of this status it inflicts (Cascadia Empowered). Absent: one. */
  readonly onProc?: string;
  /** The share each type has of its damage, where it has more than one. Absent: all of `damageType`. */
  readonly shares?: ReadonlyMap<DamageType, number>;
  /** The stacks it forces, in place of its type's one: Melee Afflictions' 6 of each status. */
  readonly forced?: readonly Proc[];
};

/** Its rank scales the chance a hit makes it, where it has one, or else its share (BIBLE §13). */
const rankedOf = ({ onCrit, chance }: SpawnInstance, pct: number, share: number) => {
  if (onCrit !== undefined) return { onCrit: onCrit * share };
  return chance === undefined ? { pct: pct * share } : { chance: chance * share };
};

const choosesElement = ({ module }: Equipped) =>
  (module.spawns ?? []).some(({ damageType }) => damageType === 'chosen');

/**
 * The extra hits the equipped modules give, each at its module's rank and its caster's ability
 * strength where it scales with it (BIBLE §13), of the element the build
 * picked where it picks one (Resupply). A module that needs a pick and has none gives none.
 */
export const collectSpawns = (equipped: readonly Equipped[]) => ({
  spawns: equipped.flatMap(({ module, share, strength, element }) =>
    (module.spawns ?? []).flatMap((spawn): readonly CollectedSpawn[] => {
      const damageType = spawn.damageType === 'chosen' ? element : spawn.damageType;
      if (damageType === undefined) return [];
      const source = { id: module.id, name: module.name };
      const pct = spawn.pct * (spawn.scalesWithAbilityStrength === true ? strength : 1);
      return [{ ...spawn, damageType, source, ...rankedOf(spawn, pct, share) }];
    }),
  ),
  warnings: equipped
    .filter((each) => each.element === undefined && choosesElement(each))
    .map(({ module }): Warning => ({ code: 'noElementChosen', moduleId: module.id })),
});

type Fitted = Pick<Weapon, 'class' | 'ammo' | 'slot'>;

/** The attack it comes of: its weapon and tags (`attackTagsOf`). */
type Making = { readonly weapon: Fitted; readonly tags: ReadonlySet<string> };

/** Its filter lets the attack's tags in, as an effect's does (`selectEffects`). */
export const isLetIn = (
  { attackTags, exceptTags = [] }: NonNullable<SpawnInstance['filter']>,
  tags: ReadonlySet<string>,
) => (attackTags?.some((tag) => tags.has(tag)) ?? true) && !exceptTags.some((tag) => tags.has(tag));

const fits = ({ notOnBatteries, filter = {} }: CollectedSpawn, { weapon, tags }: Making) =>
  (notOnBatteries !== true || weapon.ammo?.reloadStyle !== 'battery') && isLetIn(filter, tags);

const isDoubledOn = ({ doubledFor = [] }: CollectedSpawn, weapon: Fitted) =>
  doubledFor.some((each) => each === weapon.slot || weapon.class.some((type) => type === each));

const statusOf = (
  damageType: DamageType | 'weapon',
  { damageTypes }: Pick<Library, 'damageTypes'>,
) => (damageType === 'weapon' ? undefined : damageTypes.get(damageType)?.proc);

/** A spawn of each status's own type is one of each type whose status a hit can inflict. */
const typedOf = (
  spawn: CollectedSpawn,
  library: Pick<Library, 'damageTypes'>,
): readonly Spawn[] => {
  const { damageType } = spawn;
  if (damageType === 'proc') {
    return [...library.damageTypes.values()].flatMap(({ id, proc }) =>
      proc === undefined ? [] : [{ ...spawn, damageType: id, status: proc, onProc: proc }],
    );
  }
  const status = statusOf(damageType, library);
  return [{ ...spawn, damageType, ...(status === undefined ? {} : { status }) }];
};

/**
 * A copy of the hit makes another of the first other extra hit instead, if there is one: a crit
 * with Melee Duplicate makes two of Toxic Lash's or Xata's Whisper's, and no copy (the wiki's Melee
 * Duplicate and Extra Hit pages, Bugs). The first stands for the ability in the earlier slot.
 */
const copied = (spawns: readonly Spawn[]): readonly Spawn[] => {
  const other = spawns.find(
    ({ damageType, onProc }) => damageType !== 'weapon' && onProc === undefined,
  );
  if (other === undefined) return spawns;
  return spawns.map((spawn) => {
    const { damageType, source, onCrit } = spawn;
    if (damageType !== 'weapon') return spawn;
    return { ...other, source, ...(onCrit === undefined ? {} : { onCrit }) };
  });
};

/**
 * The extra hits of an attack's hits on this weapon: doubled on the classes or slots a spawn says,
 * none on a battery weapon for one that says so (the wiki's Resupply page), and none of an attack
 * its filter leaves out (Thunderbolt's page).
 */
export const spawnsOf = (
  spawns: readonly CollectedSpawn[],
  library: Pick<Library, 'damageTypes'>,
  making: Making,
): readonly Spawn[] =>
  copied(
    spawns
      .filter((spawn) => fits(spawn, making))
      .flatMap((spawn) =>
        typedOf(
          { ...spawn, pct: spawn.pct * (isDoubledOn(spawn, making.weapon) ? 2 : 1) },
          library,
        ),
      ),
  );
