import type { Attack } from '@abacus/data/schema/attack';
import type { Slot, WeaponClass } from '@abacus/data/schema/weaponClass';

/** The wiki's words for our vocabulary. A word missing here is a note, never a guess. */
export const SLOTS: Readonly<Record<string, Slot>> = { Primary: 'primary', Secondary: 'secondary' };

export const CLASSES: Readonly<Record<string, WeaponClass>> = {
  Rifle: 'rifle',
  Shotgun: 'shotgun',
  'Sniper Rifle': 'sniper',
  Bow: 'bow',
  Crossbow: 'crossbow',
  Launcher: 'launcher',
  Speargun: 'speargun',
  Pistol: 'pistol',
  'Dual Pistols': 'dual-pistol',
  'Shotgun Sidearm': 'shotgun-sidearm',
  'Dual Shotguns': 'dual-shotgun',
  Thrown: 'thrown',
  Tome: 'tome',
};

/** Fire rate bonuses count double on bows (BIBLE §9, T-10's Paris). */
export const DOUBLED_FIRE_RATE: readonly WeaponClass[] = ['bow'];

export const TRIGGERS: Readonly<Record<string, Attack['trigger']>> = {
  Auto: 'auto',
  'Semi-Auto': 'semi',
  Semi: 'semi',
  Burst: 'burst',
  Charge: 'charge',
  Held: 'held',
  Duplex: 'duplex',
  Active: 'active',
  'Auto-Spool': 'autoSpool',
};

export const SHOT_TYPES: Readonly<Record<string, Attack['shotType']>> = {
  'Hit-Scan': 'hitscan',
  Hitscan: 'hitscan',
  Projectile: 'projectile',
  AoE: 'aoe',
};

/** Forced procs the wiki names by status, not by damage type, by their ids in statuses.json. */
export const PROC_STATUSES: Readonly<Record<string, string>> = {
  Knockdown: 'knockdown',
  Ragdoll: 'ragdoll',
};
