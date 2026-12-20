import { attackIdOf, damageOf, forcedOf, leftAfter } from './attackParts';
import type { AttackContext } from './gunTiming';
import { timingOf, triggerOf } from './gunTiming';
import type { LuaTable } from './lua';
import type { Notes } from './read';
import { field, lookup, numberAt, stringAt, tableAt } from './read';
import { SHOT_TYPES, TRIGGERS } from './vocabulary';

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
