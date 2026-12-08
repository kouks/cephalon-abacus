import { DAMAGE_TYPES } from '@abacus/data/schema/damageType';
import type { DamageType } from '@abacus/data/schema/damageType';

import type { LuaTable } from './lua';
import type { Notes } from './read';
import { field, listAt, lookup, numberAt, slugOf, stringAt, tableAt } from './read';
import { PROC_STATUSES, SHOT_TYPES, TRIGGERS } from './vocabulary';

/** What an attack's mapping needs from its weapon. */
export type AttackContext = {
  readonly notes: Notes;
  /** The weapon's trigger, which an attack without its own has. */
  readonly trigger: string | undefined;
  /** Shots to its full fire rate, where it spools up. */
  readonly spool: number | undefined;
  /** The status each damage type procs, by the type's id. */
  readonly procs: ReadonlyMap<string, string>;
  /** The weapon's attacks, to find those this one sets off. */
  readonly siblings: readonly LuaTable[];
};

/** The library's id for an attack: `normal` for the wiki's "Normal Attack". */
export const attackIdOf = (name: string): string =>
  name === 'Normal Attack' ? 'normal' : slugOf(name);

const isDamageType = (type: string): type is DamageType =>
  (DAMAGE_TYPES as readonly string[]).includes(type);

const damageOf = (attack: LuaTable, notes: Notes) =>
  Object.fromEntries(
    Object.entries(tableAt(attack, 'Damage') ?? {}).flatMap(([type, amount]) => {
      const id = type.toLowerCase();
      if (isDamageType(id) && typeof amount === 'number') return [[id, amount] as const];
      notes.add(`Damage.${type}`, amount);
      return [];
    }),
  );

/** What is left of the damage, as the wiki writes the decimal: 1 − 0.8 is 0.2, not 0.19999…. */
const leftAfter = (reduction: number) => Math.round((1 - reduction) * 1e6) / 1e6;

/** A shot's falloff with distance, or an explosion's from its centre (BIBLE §4). */
const reachOf = (attack: LuaTable, isAoE: boolean, notes: Notes) => {
  const falloff = tableAt(attack, 'Falloff') ?? {};
  const [start, end, reduction] = ['StartRange', 'EndRange', 'Reduction'].map((key) =>
    numberAt(falloff, key),
  );
  if (!isAoE) {
    const shot = { start, end, minPct: reduction === undefined ? undefined : leftAfter(reduction) };
    return {
      ...field('range', numberAt(attack, 'Range')),
      ...field('falloff', end === undefined ? undefined : shot),
    };
  }
  if (end === undefined || reduction === undefined) notes.add('Falloff', falloff);
  const edgePct = reduction === undefined ? undefined : leftAfter(reduction);
  return { aoe: { radius: end, centerPct: 1, edgePct } };
};

const forcedOf = (attack: LuaTable, { procs, notes }: AttackContext) => {
  const counts = new Map<string, number>();
  for (const name of listAt(attack, 'ForcedProcs')) {
    const status =
      typeof name === 'string' ? (PROC_STATUSES[name] ?? procs.get(name.toLowerCase())) : undefined;
    if (status === undefined) notes.add('ForcedProcs', name);
    else counts.set(status, (counts.get(status) ?? 0) + 1);
  }
  return counts.size === 0
    ? {}
    : { forcedProcs: [...counts].map(([status, count]) => ({ status, count })) };
};

/** The attacks this one sets off: those whose parent it is. */
const linkedOf = (attack: LuaTable, siblings: readonly LuaTable[]) => {
  const index = numberAt(attack, 'AttackIndex');
  const ids = siblings
    .filter((sibling) => index !== undefined && numberAt(sibling, 'AttackParentIndex') === index)
    .map((sibling) => attackIdOf(stringAt(sibling, 'AttackName') ?? ''));
  return ids.length === 0 ? {} : { linkedAttacks: ids };
};

/** Ammo a shot uses: what it says, or none for one another attack sets off (an explosion). */
const ammoCostOf = (attack: LuaTable, notes: Notes) => {
  const cost = numberAt(attack, 'AmmoCost');
  if (cost !== undefined || numberAt(attack, 'AttackParentIndex') !== undefined) return cost ?? 0;
  notes.add('AmmoCost', null);
  return undefined;
};

const timingOf = (attack: LuaTable, trigger: string | undefined, { spool }: AttackContext) => ({
  ...field('chargeTime', numberAt(attack, 'ChargeTime')),
  ...field('burstCount', numberAt(attack, 'BurstCount')),
  ...field('burstDelay', numberAt(attack, 'BurstDelay')),
  ...(trigger === 'autoSpool' ? { spool: { shotsToMax: spool } } : {}),
});

/** One of the wiki's attacks, as ours (BIBLE §4); the schema checks it once overrides apply. */
export const gunAttackOf = (attack: LuaTable, weapon: AttackContext) => {
  const name = stringAt(attack, 'AttackName') ?? '';
  const notes: Notes = { add: (key, value) => weapon.notes.add(`${name}.${key}`, value) };
  const context = { ...weapon, notes };
  const trigger = lookup(TRIGGERS, stringAt(attack, 'Trigger') ?? weapon.trigger, {
    notes,
    at: 'Trigger',
  });
  const shotType = lookup(SHOT_TYPES, stringAt(attack, 'ShotType'), { notes, at: 'ShotType' });
  const punchThrough = numberAt(attack, 'PunchThrough');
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
    ammoCost: ammoCostOf(attack, notes),
    ...timingOf(attack, trigger, context),
    ...reachOf(attack, shotType === 'aoe', notes),
    ...(punchThrough ? { punchThrough } : {}),
    ...field('projectileSpeed', numberAt(attack, 'ShotSpeed')),
    ...forcedOf(attack, context),
    ...linkedOf(attack, weapon.siblings),
    flags: shotType === 'aoe' ? ['canCrit', 'isAoE'] : ['canHeadshot', 'canCrit'],
  };
};
