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

/**
 * An exalted gun's class: the one whose mods its page says it takes, as the Exalted Weapon page has
 * it: "All Exalted weapons use the Mod classes expected for the class of weapon" (ABA-435).
 */
export const EXALTED_CLASSES: Readonly<Record<string, WeaponClass>> = {
  'Artemis Bow': 'bow', // "Can use the bow-exclusive Thunderbolt mod."
  'Artemis Bow Prime': 'bow',
  Lizzie: 'rifle', // "Lizzie uses Rifle Mods."
  Neutralizer: 'sniper', // "Neutralizer uses Rifle Mods and can equip Sniper Mods."
  'Balefire Charger': 'pistol', // "The Balefire Charger uses Pistol Mods."
  'Balefire Charger Prime': 'pistol',
  Corecracker: 'pistol', // "Corecracker uses Pistol Mods."
  'Dex Pixia': 'pistol', // Update 23 "changed the mods that affect Dex Pixia from Primary to Secondary"
  'Dex Pixia Prime': 'pistol',
  Glory: 'pistol', // "Glory uses Pistol Mods."
  Noctua: 'tome', // "Being a tome, Noctua can use the exclusive Tome Mods" and secondary mods.
  Regulators: 'pistol', // Its damage bonus "stacks additively with damage mods like Hornet Strike".
  'Regulators Prime': 'pistol',
};

/** Fire rate bonuses count double on bows and crossbows (BIBLE §9: T-10's Paris, T-91's Zhuge Prime). */
export const DOUBLED_FIRE_RATE: readonly WeaponClass[] = ['bow', 'crossbow'];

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
  // The wiki's Trigger Type page: a tap charges it in full, and it can't be released early.
  'Auto-Charge': 'charge',
  // The same page: bursts "while the fire button is held down" (Battacor), or the whole magazine
  // in one (`burstCountOf`); and a full charge fires itself, the next charging while held (Tenet Ferrox).
  'Auto-Burst': 'burst',
  'Mag Burst': 'burst',
  'Charged Auto': 'charge',
};

/**
 * What follows a charged shot where the wiki's Fire Rate page says other than its fire delay: the
 * Lanka goes straight to its next charge. The page names the Epitaph an exception too, but the
 * Epitaph's own page says it waits its fire delay and never reloads, which is the rule (ABA-331).
 */
export const AFTER_CHARGE: Readonly<Record<string, Attack['afterCharge']>> = {
  Lanka: 'none',
};

export const SHOT_TYPES: Readonly<Record<string, Attack['shotType']>> = {
  'Hit-Scan': 'hitscan',
  Hitscan: 'hitscan',
  Projectile: 'projectile',
  AoE: 'aoe',
};

/**
 * Forced procs with no effect on damage, left out, as a status would count for Condition Overload: a
 * stagger is only an animation (Pavel, ABA-289), and Condition Overload's page counts neither a disarm
 * nor a blind, which opens an enemy to finishers (the Caustacyst's page, ABA-479).
 */
export const ANIMATION_PROCS: readonly string[] = ['Stagger', 'Big Stagger', 'Disarmed', 'Blind'];

/** Forced procs the wiki names by status, not by damage type, by their ids in statuses.json. */
export const PROC_STATUSES: Readonly<Record<string, string>> = {
  Knockdown: 'knockdown',
  Ragdoll: 'ragdoll',
  Lifted: 'lifted',
  Stun: 'stun',
};

/** Families whose Incarnon form charges on direct hits, not weak point hits (the wiki's Incarnon page). */
export const DIRECT_HIT_CHARGE: readonly string[] = ['angstrum', 'torid'];

/** A melee form turns on with a heavy attack at 6x and lasts 180 s (the wiki's Incarnon page)... */
export const MELEE_FORM = { combo: 6, duration: 180 } as const;

/** ...but for these families, as it or their own pages say (Praedos's and Thalys's, ABA-483). */
export const MELEE_FORM_EXCEPTIONS: Readonly<
  Record<string, { readonly combo?: number; readonly duration?: number }>
> = {
  innodem: { combo: 5, duration: 90 },
  praedos: { combo: 5, duration: 90 },
  thalys: { duration: 90 },
  ruvox: { duration: 90 },
  obex: { duration: 90 },
};
