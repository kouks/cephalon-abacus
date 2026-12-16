import type { Attack } from '@abacus/data/schema/attack';

import { attackIdOf, damageOf, forcedOf, leftAfter } from './attackParts';
import type { LuaTable } from './lua';
import type { Notes } from './read';
import { field, lookup, numberAt, stringAt, tableAt } from './read';
import { SHOT_TYPES, TRIGGERS } from './vocabulary';

/** What an attack's mapping needs from its weapon. */
export type AttackContext = {
  readonly notes: Notes;
  /** The weapon's trigger, which an attack without its own has, or a part of (`triggerOf`). */
  readonly trigger: string | undefined;
  /** The wiki gives it no magazine: an exalted gun that spends energy or shields, or the Grimoire. */
  readonly noMagazine?: boolean;
  /** Shots to its full fire rate, where it spools up. */
  readonly spool: number | undefined;
  /** What follows its charged shots, which the wiki's data doesn't say (`afterChargeOf`). */
  readonly afterCharge: Attack['afterCharge'] | undefined;
  /** The status each damage type procs, by the type's id. */
  readonly procs: ReadonlyMap<string, string>;
  /** The weapon's attacks, to find those this one sets off. */
  readonly siblings: readonly LuaTable[];
};

/** A shot's falloff with distance, none where it loses nothing (Soma's form: 0 to 0 m). */
const shotFalloffOf = (start?: number, end?: number, reduction?: number) => {
  if (end === undefined || reduction === 0) return undefined;
  return { start, end, minPct: reduction === undefined ? undefined : leftAfter(reduction) };
};

/** A shot's falloff with distance, or an explosion's from its centre (BIBLE §4). */
export const reachOf = (attack: LuaTable, isAoE: boolean, notes: Notes) => {
  const falloff = tableAt(attack, 'Falloff') ?? {};
  const [start, end, reduction] = ['StartRange', 'EndRange', 'Reduction'].map((key) =>
    numberAt(falloff, key),
  );
  if (!isAoE) {
    const range = numberAt(attack, 'Range');
    return {
      // A range of 0 (Vondar's) is none, as a shot speed of 0 is (ABA-491).
      ...(range ? { range } : {}),
      ...field('falloff', shotFalloffOf(start, end, reduction)),
    };
  }
  if (end === undefined || reduction === undefined) notes.add('Falloff', falloff);
  const edgePct = reduction === undefined ? undefined : leftAfter(reduction);
  return { aoe: { radius: end, centerPct: 1, edgePct } };
};

/** The attacks this one sets off: those whose parent it is. */
const linkedOf = (attack: LuaTable, siblings: readonly LuaTable[]) => {
  const index = numberAt(attack, 'AttackIndex');
  const ids = siblings
    .filter((sibling) => index !== undefined && numberAt(sibling, 'AttackParentIndex') === index)
    .map((sibling) => attackIdOf(stringAt(sibling, 'AttackName') ?? ''));
  return ids.length === 0 ? {} : { linkedAttacks: ids };
};

/**
 * Ammo a shot uses: none on a gun with no magazine, which spends none, or energy or shields the
 * library leaves out (ABA-435); else what it says, none for one another attack sets off (an explosion), and a round of
 * the gauge for an Incarnon form's, whose magazine is its gauge in rounds (BIBLE §14).
 */
const ammoCostOf = (attack: LuaTable, { notes, noMagazine }: AttackContext) => {
  if (noMagazine === true) return 0;
  const cost = numberAt(attack, 'AmmoCost');
  if (cost !== undefined || numberAt(attack, 'AttackParentIndex') !== undefined) return cost ?? 0;
  if (numberAt(attack, 'IncarnonCharges') !== undefined) return 1;
  notes.add('AmmoCost', null);
  return undefined;
};

/** The attack that sets this one off, if any. */
const parentOf = (attack: LuaTable, siblings: readonly LuaTable[]) => {
  const index = numberAt(attack, 'AttackParentIndex');
  if (index === undefined) return undefined;
  return siblings.find((each) => numberAt(each, 'AttackIndex') === index);
};

/**
 * An attack's trigger in the wiki's words: its own, else its parent's, else its weapon's (ABA-438).
 * Where the weapon's has a part per firing mode ("Auto / Charge"), an attack has the part at its
 * `AttackIndex`; one past the last parts keeps the whole, a note (ABA-319).
 */
const triggerOf = (attack: LuaTable, weapon: AttackContext): string | undefined => {
  const own = stringAt(attack, 'Trigger');
  const parent = parentOf(attack, weapon.siblings);
  if (own !== undefined) return own;
  if (parent !== undefined) return triggerOf(parent, weapon);
  const parts = (weapon.trigger ?? '').split(' / ');
  if (parts.length < 2) return weapon.trigger;
  return parts[(numberAt(attack, 'AttackIndex') ?? 0) - 1] ?? weapon.trigger;
};

/**
 * A timing of its own, or else its parent's, or theirs: an explosion goes off with the shot that sets
 * it off, and so do the bomblets it scatters (Phantasma's, ABA-441).
 */
const timeAt = (attack: LuaTable, key: string, context: AttackContext): number | undefined => {
  const parent = parentOf(attack, context.siblings);
  return numberAt(attack, key) ?? (parent === undefined ? undefined : timeAt(parent, key, context));
};

/** A burst's shots: a Mag Burst's are the whole magazine (the wiki's Trigger Type page, ABA-438). */
const burstCountOf = (attack: LuaTable, context: AttackContext) =>
  triggerOf(attack, context) === 'Mag Burst' ? 'magazine' : timeAt(attack, 'BurstCount', context);

const timingOf = (attack: LuaTable, trigger: string | undefined, context: AttackContext) => ({
  ...field('chargeTime', timeAt(attack, 'ChargeTime', context)),
  ...(trigger === 'charge' ? field('afterCharge', context.afterCharge) : {}),
  ...field('burstCount', burstCountOf(attack, context)),
  ...field('burstDelay', timeAt(attack, 'BurstDelay', context)),
  ...field('explosionDelay', numberAt(attack, 'ExplosionDelay')),
  ...(trigger === 'autoSpool' ? { spool: { shotsToMax: context.spool } } : {}),
});

/** One of the wiki's attacks, as ours (BIBLE §4); the schema checks it once overrides apply. */
export const gunAttackOf = (attack: LuaTable, weapon: AttackContext) => {
  const name = stringAt(attack, 'AttackName') ?? '';
  const notes: Notes = { add: (key, value) => weapon.notes.add(`${name}.${key}`, value) };
  const context = { ...weapon, notes };
  const trigger = lookup(TRIGGERS, triggerOf(attack, weapon), { notes, at: 'Trigger' });
  const shotType = lookup(SHOT_TYPES, stringAt(attack, 'ShotType'), { notes, at: 'ShotType' });
  const punchThrough = numberAt(attack, 'PunchThrough');
  const shotSpeed = numberAt(attack, 'ShotSpeed');
  return {
    id: attackIdOf(name),
    name,
    damage: damageOf(attack, notes),
    trigger,
    shotType,
    multishot: numberAt(attack, 'Multishot'),
    critChance: numberAt(attack, 'CritChance'),
    critMultiplier: numberAt(attack, 'CritMultiplier'),
    statusChance: numberAt(attack, 'StatusChance'),
    fireRate: numberAt(attack, 'FireRate'),
    ammoCost: ammoCostOf(attack, context),
    ...timingOf(attack, trigger, context),
    ...reachOf(attack, shotType === 'aoe', notes),
    ...(punchThrough ? { punchThrough } : {}),
    // A speed of 0 is none given: Gammacor's form, whose shot does fly.
    ...(shotSpeed ? { projectileSpeed: shotSpeed } : {}),
    ...forcedOf(attack, context),
    ...linkedOf(attack, weapon.siblings),
    flags: shotType === 'aoe' ? ['canCrit', 'isAoE'] : ['canHeadshot', 'canCrit'],
  };
};
