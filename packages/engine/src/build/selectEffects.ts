import { findBucket } from '@abacus/data/load/findBucket';
import type { Reference } from '@abacus/data/load/library';
import type { Attack } from '@abacus/data/schema/attack';
import type { Bucket } from '@abacus/data/schema/bucket';
import type { DamageType } from '@abacus/data/schema/damageType';
import type { BodyPart, Scope } from '@abacus/data/schema/effect';
import type { Weapon } from '@abacus/data/schema/weapon';

import type { CollectedEffect } from './types';

/** What a number is being worked out for. Effects whose filters don't match it are left out. */
export type Selection = {
  readonly scope: Scope;
  readonly attackTags: ReadonlySet<string>;
  readonly bodyParts?: ReadonlySet<BodyPart>;
  readonly damageType?: DamageType;
};

/** Another of the weapon's attacks sets it off: a Kuva Bramma's bombs, of its arrow. */
const isLinked = ({ attacks, incarnon }: Weapon, { id }: Attack) =>
  [...attacks, ...(incarnon?.attacks ?? [])].some(({ linkedAttacks = [] }) =>
    linkedAttacks.includes(id),
  );

/**
 * What `filter.attackTags` can name: the attack's trigger, shot type and flags, `linked` where
 * another attack sets it off, and the weapon's slot, classes and tags (an Entropic Eximus takes less
 * from primary and secondary weapons alone).
 */
export const attackTagsOf = (weapon: Weapon, attack: Attack): ReadonlySet<string> =>
  new Set([
    attack.trigger,
    attack.shotType,
    ...(attack.flags ?? []),
    ...(isLinked(weapon, attack) ? ['linked'] : []),
    weapon.slot,
    ...weapon.class,
    ...(weapon.compatTags ?? []),
  ]);

/** The selection for an attack's own stats. */
export const selectionOf = (weapon: Weapon, attack: Attack): Selection => ({
  scope: attack.flags?.includes('isAoE') === true ? 'aoe' : 'direct',
  attackTags: attackTagsOf(weapon, attack),
});

/** A hit on the parts counts for one: `body` for any of them but a head. */
const isOn = (part: BodyPart, parts: ReadonlySet<BodyPart> | undefined) =>
  part === 'body' ? parts?.has('head') === false : parts?.has(part) === true;

/** A bucket without a scope (fire rate, magazine) is not about damage, so it reaches everything. */
const reaches = ({ scope: reach, bodyPart }: Bucket, { scope, bodyParts }: Selection) => {
  const isInScope = Object.keys(reach).length === 0 || reach[scope] !== undefined;
  return isInScope && (bodyPart === undefined || isOn(bodyPart, bodyParts));
};

const matches = <Value>(wanted: readonly Value[] | undefined, has: (value: Value) => boolean) =>
  wanted?.some(has) ?? true;

/** An attack that can't be aimed takes nothing that needs aiming: Wild Frenzy's (its page). */
const isOutOfAim = ({ condition }: CollectedEffect, { attackTags }: Selection) =>
  attackTags.has('noAiming') &&
  (condition?.trigger === 'whileAiming' || condition?.requires?.includes('whileAiming') === true);

/**
 * An attack that takes universal bonuses alone takes none of melee's own: an Energy Disk (ABA-479).
 * One that takes melee's own alone takes none of the universal ones: the Caustacyst's pools (ABA-466).
 */
const isOthers = ({ bucket, meleeOnly }: CollectedEffect, { attackTags }: Selection) =>
  meleeOnly === true
    ? attackTags.has('universalDamage')
    : bucket === 'damage.base' && attackTags.has('meleeDamage');

/** A stance's slam takes no bonus to base damage, as Pressure Point's: T-103's 300 (ABA-619). */
const missesSlam = ({ bucket }: CollectedEffect, { attackTags }: Selection) =>
  bucket === 'damage.base' && attackTags.has('stanceSlam');

/** What raises damage but base damage and faction bonuses, or the chances of a crit or a status. */
const BEYOND_BASE =
  /^(?:damage\.(?!base$|faction)|crit\.|attrition\.|status\.chance|base\.(?:damage|crit|status))/;

/** An attack that takes base damage and faction bonuses alone: napalm, though not its DoTs (ABA-642). */
const missesPlain = ({ bucket }: CollectedEffect, { attackTags, scope }: Selection) =>
  attackTags.has('baseDamageOnly') &&
  (scope === 'direct' || scope === 'aoe') &&
  BEYOND_BASE.test(bucket);

/** Whether an attack's own rules keep the effect off it, whatever the effect's filter says. */
const isKeptOff = (effect: CollectedEffect, selection: Selection) =>
  isOutOfAim(effect, selection) ||
  isOthers(effect, selection) ||
  missesSlam(effect, selection) ||
  missesPlain(effect, selection);

const passesFilter = ({ filter = {} }: CollectedEffect, selection: Selection) => {
  const parts = filter.bodyPart === undefined ? undefined : [filter.bodyPart];
  return (
    matches(filter.attackTags, (tag) => selection.attackTags.has(tag)) &&
    !(filter.exceptTags ?? []).some((tag) => selection.attackTags.has(tag)) &&
    matches(filter.damageTypes, (type) => type === selection.damageType) &&
    matches(parts, (part) => isOn(part, selection.bodyParts))
  );
};

/** The effects that apply to a selection. An effect's own scope narrows its bucket's. */
export const selectEffects = (
  effects: readonly CollectedEffect[],
  selection: Selection,
  reference: Pick<Reference, 'buckets' | 'factions'>,
): readonly CollectedEffect[] =>
  effects.filter((effect) => {
    const bucket = findBucket(effect.bucket, reference);
    if (bucket === undefined || !reaches(bucket, selection)) return false;
    const isInScope = effect.scope?.includes(selection.scope) ?? true;
    return isInScope && !isKeptOff(effect, selection) && passesFilter(effect, selection);
  });
