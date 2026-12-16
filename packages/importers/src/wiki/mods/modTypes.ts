/** A mod's `Type` in our words, and what its card shows (ABA-159, ABA-195). */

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
export const MOD_TYPES: Readonly<
  Record<string, { readonly kind: 'mod' | 'aura'; readonly compat: object; readonly frame?: true }>
> = {
  Rifle: { kind: 'mod', compat: { slots: ['primary'], classes: RIFLES } },
  'Assault Rifle': { kind: 'mod', compat: { slots: ['primary'], classes: ['rifle'] } },
  Sniper: { kind: 'mod', compat: { slots: ['primary'], classes: ['sniper'] } },
  Shotgun: { kind: 'mod', compat: { slots: ['primary'], classes: ['shotgun'] } },
  Primary: { kind: 'mod', compat: { slots: ['primary'] } },
  // A tome takes "standard Secondary Weapon mods" too (the Grimoire's and Noctua's pages, ABA-435).
  Pistol: { kind: 'mod', compat: { slots: ['secondary'], classes: [...PISTOLS, 'tome'] } },
  Melee: { kind: 'mod', compat: { slots: ['melee'] } },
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
