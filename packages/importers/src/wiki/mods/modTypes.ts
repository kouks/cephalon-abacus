/** A mod's `Type` in our words, and what its card shows (ABA-159, ABA-195). */

import type { Slot } from '@abacus/data/schema/weaponClass';

const RIFLES = ['rifle', 'bow', 'crossbow', 'launcher', 'sniper', 'speargun'];
const PISTOLS = ['pistol', 'dual-pistol', 'shotgun-sidearm', 'dual-shotgun', 'thrown', 'crossbow'];
const EVERY_WEAPON = [
  'primary',
  'secondary',
  'melee',
  'archgun',
  'archmelee',
  'companion',
  'exalted',
  'amp',
  'railjack',
];

/**
 * A mod's `Type`: the slots and classes it fits, and its kind. A Warframe mod's stats are the
 * Warframe's, which no weapon reads, so it has no effects (`frame`); the library has it for its set.
 */
type ModType = { readonly kind: 'mod' | 'aura'; readonly compat: object; readonly frame?: true };

export const MOD_TYPES: Readonly<Record<string, ModType>> = {
  Rifle: { kind: 'mod', compat: { slots: ['primary'], classes: RIFLES } },
  'Assault Rifle': { kind: 'mod', compat: { slots: ['primary'], classes: ['rifle'] } },
  Sniper: { kind: 'mod', compat: { slots: ['primary'], classes: ['sniper'] } },
  Shotgun: { kind: 'mod', compat: { slots: ['primary'], classes: ['shotgun'] } },
  Primary: { kind: 'mod', compat: { slots: ['primary'] } },
  // A tome takes "standard Secondary Weapon mods" too (the Grimoire's and Noctua's pages, ABA-435).
  Pistol: { kind: 'mod', compat: { slots: ['secondary'], classes: [...PISTOLS, 'tome'] } },
  Melee: { kind: 'mod', compat: { slots: ['melee'] } },
  Thrown: { kind: 'mod', compat: { slots: ['secondary'], classes: ['thrown'] } },
  Tome: { kind: 'mod', compat: { slots: ['secondary'], classes: ['tome'] } },
  // Thunderbolt's page puts crossbows with the bows (ABA-524).
  Bow: { kind: 'mod', compat: { slots: ['primary'], classes: ['bow', 'crossbow'] } },
  // A glaive's: the Wolf Sledge throws too, but takes none (its page, ABA-442).
  'Thrown Melee': { kind: 'mod', compat: { slots: ['melee'], classes: ['glaive'] } },
  Warframe: { kind: 'mod', compat: { slots: ['warframe'] }, frame: true },
  Aura: { kind: 'aura', compat: { slots: EVERY_WEAPON } },
};

export const RARITIES: Readonly<Record<string, string>> = {
  Common: 'common',
  Uncommon: 'uncommon',
  Rare: 'rare',
  Legendary: 'legendary',
};

/** The classes whose cards look their own; any other class looks as its rarity. */
export const FAMILIES: Readonly<Record<string, string>> = {
  Amalgam: 'amalgam',
  Archon: 'archon',
  Galvanized: 'galvanized',
  Peculiar: 'peculiar',
  Requiem: 'requiem',
};

/** The library file each `Type` goes in: `mods/<file>.json`, `arcanes/<file>.json`. */
export const FILES = {
  mods: {
    Rifle: 'rifle',
    'Assault Rifle': 'rifle',
    Sniper: 'rifle',
    Shotgun: 'shotgun',
    Primary: 'primary',
    Bow: 'primary',
    Pistol: 'pistol',
    Thrown: 'pistol',
    Tome: 'pistol',
    Melee: 'melee',
    'Thrown Melee': 'melee',
    Warframe: 'warframe',
    Aura: 'aura',
  },
  arcanes: {
    Primary: 'primary',
    Bow: 'primary',
    Shotgun: 'primary',
    Secondary: 'secondary',
    Melee: 'melee',
    Warframe: 'warframe',
  },
} as const satisfies Record<string, Record<string, string>>;

/** The library's weapons by name, for an augment's `Type`: "Hek", "Paris Prime" (ABA-522). */
type AugmentTarget = { readonly id: string; readonly slot: Slot; readonly family?: string };

export type AugmentTargets = ReadonlyMap<string, AugmentTarget>;

/** The library's weapons as an augment's `Type` names them. */
export const augmentTargets = (
  weapons: readonly (AugmentTarget & { readonly name: string })[],
): AugmentTargets => new Map(weapons.map((weapon) => [weapon.name, weapon]));

/**
 * An augment's `Type` is its weapon's name. It fits the weapon's family, the variants its page names
 * (Scattered Justice: Hek, Kuva Hek); a `Type` that names a variant fits that variant alone, as
 * Gilded Truth fits the Burston Prime and not the Burston (their pages). Overrides narrow the rest.
 */
export const augmentType = ({ id, slot, family }: AugmentTarget): ModType => ({
  kind: 'mod',
  compat: family === id ? { slots: [slot], families: [family] } : { slots: [slot], weapons: [id] },
});
