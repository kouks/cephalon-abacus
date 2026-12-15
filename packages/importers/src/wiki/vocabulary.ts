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
 * Forced procs that are only an animation, with no effect on damage (Pavel, ABA-289): left out, as a
 * status would count for Condition Overload.
 */
export const ANIMATION_PROCS: readonly string[] = ['Stagger', 'Big Stagger'];

/** Forced procs the wiki names by status, not by damage type, by their ids in statuses.json. */
export const PROC_STATUSES: Readonly<Record<string, string>> = {
  Knockdown: 'knockdown',
  Ragdoll: 'ragdoll',
  Lifted: 'lifted',
};

/**
 * A class whose heavy attack is several hits that proc apart: each hit's share of the normal attack
 * and its forced procs, from the wiki's Melee page (BIBLE §12). The weapon data gives one total,
 * which disagrees with the page on most of these (a dagger's 200%, a heavy scythe's 1800%); T-15
 * sided with the page on the dagger (ABA-90), so the page is the rule (ABA-290) [W?].
 */
export const HEAVY_HITS: Readonly<Record<string, readonly HeavyHit[]>> = {
  'assault-saw': [[1], [1], [1], [1, ['bleed']], [1, ['bleed']], [1, ['bleed']]],
  bayonet: [[5, ['weakened']], [5]],
  dagger: [[2.5, ['knockback', 'bleed']], [2.5]],
  'dual-daggers': [
    [2.5, ['bleed']],
    [2.5, ['bleed']],
  ],
  'dual-nikanas': [[2, ['bleed']], [2, ['knockback']], [2, ['knockdown']], [6]],
  'dual-swords': [
    [2.5, ['knockdown']],
    [2.5, ['knockdown']],
  ],
  // The page's two 100% Ragdoll hits show no number: two shots alone (T-130).
  gunblade: [[4], [4]],
  'heavy-scythe': [
    [2, ['knockback']],
    [2, ['bleed']],
    [2, ['knockdown']],
  ],
  machete: [[1.25], [1.25], [1.25, ['bleed']], [1.25]],
  tonfa: [
    [2.5, ['bleed']],
    [2.5, ['bleed']],
  ],
  warfan: [
    [2.5, ['bleed']],
    [2.5, ['bleed']],
  ],
};

/** A heavy hit: × the normal attack, and the statuses it forces. */
export type HeavyHit = readonly [share: number, procs?: readonly string[]];

/**
 * A class's heavy attack's forced procs, where it is one hit, from the wiki's Melee page (BIBLE
 * §12): Lifted on a heavy blade, which the weapon data lacks (Pavel saw it).
 */
export const HEAVY_PROCS: Readonly<Record<string, readonly string[]>> = {
  'blade-and-whip': ['knockdown'],
  claws: ['bleed'],
  'exalted-weapon': [],
  fist: ['knockdown'],
  hammer: ['lifted'],
  'heavy-blade': ['lifted'],
  nikana: ['bleed'],
  nunchaku: ['knockdown'],
  polearm: ['knockdown'],
  rapier: ['bleed'],
  scythe: ['bleed'],
  sparring: [],
  staff: ['knockdown'],
  sword: ['lifted'],
  'sword-and-shield': ['knockdown'],
  'two-handed-nikana': ['bleed'],
  whip: ['bleed'],
};

/** Families whose Incarnon form charges on direct hits, not weak point hits (the wiki's Incarnon page). */
export const DIRECT_HIT_CHARGE: readonly string[] = ['angstrum', 'torid'];

/** A melee form turns on with a heavy attack at 6x and lasts 180 s (the wiki's Incarnon page)... */
export const MELEE_FORM = { combo: 6, duration: 180 } as const;

/** ...but for these families. */
export const MELEE_FORM_EXCEPTIONS: Readonly<
  Record<string, { readonly combo?: number; readonly duration?: number }>
> = {
  innodem: { combo: 5, duration: 90 },
  ruvox: { duration: 90 },
  obex: { duration: 90 },
};
