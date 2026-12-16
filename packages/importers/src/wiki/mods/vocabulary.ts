/** The wiki's words in mod text, in ours (ABA-159): one with no entry is a note, never a guess. */

/** What a stat adds to: a bucket, its op (absent: STACKING_MULTIPLY), what it scales with. */
export type Stat = {
  readonly bucket: string;
  readonly op?: 'ADD';
  readonly times?: 'statusType' | 'comboTier';
  /** The attacks it reaches, where its words name them. Absent: those its module fits. */
  readonly filter?: {
    readonly attackTags: readonly string[];
    readonly exceptTags?: readonly string[];
  };
};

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

const TYPES = ['Heat', 'Cold', 'Electricity', 'Toxin', 'Blast', 'Corrosive', 'Gas', 'Magnetic'];
const ELEMENTS = [...TYPES, 'Radiation', 'Viral'];
const PHYSICAL = ['Impact', 'Puncture', 'Slash'];

const byName = (names: readonly string[], bucket: string) =>
  Object.fromEntries(names.map((name) => [name, { bucket: `${bucket}.${name.toLowerCase()}` }]));

/** `+N% <stat>`: a share of the stat. */
export const PERCENT_STATS: Readonly<Record<string, Stat>> = {
  Damage: { bucket: 'damage.base' },
  'Melee Damage': { bucket: 'damage.base' },
  Multishot: { bucket: 'multishot' },
  'Critical Chance': { bucket: 'crit.chance' },
  'Critical Damage': { bucket: 'crit.damage' },
  'Weak Point Critical Chance': { bucket: 'crit.chanceWeakPoint' },
  'Weak Point Damage': { bucket: 'weakPoint.damage', op: 'ADD' },
  'Status Chance': { bucket: 'status.chance' },
  'Status Duration': { bucket: 'status.duration' },
  'Status Damage': { bucket: 'status.damage' },
  'Heavy Attack Efficiency': { bucket: 'heavy.efficiency', op: 'ADD' },
  'Ammo Maximum': { bucket: 'ammoMax' },
  'Ammo Efficiency': { bucket: 'ammoEfficiency', op: 'ADD' },
  'Fire Rate': { bucket: 'fireRate' },
  'Fire Rate (x2 for Bows)': { bucket: 'fireRate' },
  'Attack Speed': { bucket: 'fireRate' },
  'Reload Speed': { bucket: 'reload' },
  'Magazine Reloaded/s when Holstered': { bucket: 'holsterReload', op: 'ADD' },
  'Magazine Capacity': { bucket: 'magazine' },
  'Blast Range': { bucket: 'aoeRadius' },
  'Projectile Speed': { bucket: 'projectileSpeed' },
  'Beam Range': { bucket: 'range', filter: { attackTags: ['BEAM'] } },
  'Combo Duration': { bucket: 'combo.duration' },
  'Direct Damage per Status Type affecting the target': {
    bucket: 'damage.conditionOverload',
    times: 'statusType',
  },
  'Melee Damage per Status Type affecting the target': {
    bucket: 'damage.conditionOverload',
    times: 'statusType',
  },
  'Critical Chance stacks with Combo Multiplier': {
    bucket: 'crit.chanceCombo',
    times: 'comboTier',
  },
  'Status Chance per Combo Multiplier': { bucket: 'status.chanceCombo', times: 'comboTier' },
  ...byName(ELEMENTS, 'damage.element'),
  ...byName(PHYSICAL, 'damage.ips'),
};

/** `+N<unit> <stat>`: an amount of it. */
export const FLAT_STATS: Readonly<Record<string, Stat & { readonly unit: string }>> = {
  'Punch Through': { bucket: 'punchThrough', op: 'ADD', unit: '' },
  'Initial Combo': { bucket: 'combo.initial', op: 'ADD', unit: '' },
  'Beam Range': { bucket: 'range', op: 'ADD', unit: 'm' },
  'Combo Duration': { bucket: 'combo.duration', op: 'ADD', unit: 's' },
};

/** `xN Damage to <faction>`: its `factionModGroup` (factions.json). */
export const FACTIONS: Readonly<Record<string, string>> = {
  Grineer: 'grineer',
  Corpus: 'corpus',
  Infested: 'infested',
  Orokin: 'orokin',
  Murmur: 'murmur',
  Sentients: 'sentient',
};

/** Stats the engine has nothing to do with: they map to no effect, and need no note. */
export const IGNORED_STATS: ReadonlySet<string> = new Set([
  'Accuracy',
  'Weapon Recoil',
  'Sprint Speed',
  'Zoom',
]);

/** Whole sentences the engine has nothing to do with. */
export const IGNORED_SENTENCES: readonly RegExp[] = [
  /^Improves the Blast Radius of weapons with Radial Attacks$/,
  /^Converts Secondary ammo pickups to [\d.]+% of Ammo Pick Up$/,
];

/** Whole sentences that lock a stat: Acuity's multishot. */
export const LOCKS: Readonly<Record<string, string>> = {
  'Multishot cannot be modified': 'multishot',
};
