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
  'Weakpoint Damage': { bucket: 'weakPoint.damage', op: 'ADD' },
  'Status Chance': { bucket: 'status.chance' },
  'Status Duration': { bucket: 'status.duration' },
  'Status Damage': { bucket: 'status.damage' },
  // Killing Blow's: it adds to Pressure Point (its page).
  'Melee Damage On Heavy Attack': { bucket: 'damage.base', filter: { attackTags: ['heavy'] } },
  'Heavy Attack Wind Up Speed': { bucket: 'heavy.windUp' },
  // Maiming Strike's: it adds to True Steel (its page), on slide attacks alone (ABA-502).
  'Critical Chance for Slide Attack': { bucket: 'crit.chance', filter: { attackTags: ['slide'] } },
  // Seismic Wave's: a multiplier of its own on base damage (its page), on slams alone.
  'Slam Attack Damage': { bucket: 'damage.multiplier.slam', filter: { attackTags: ['slam'] } },
  'Combo Count Chance': { bucket: 'combo.chance', op: 'ADD' },
  'Additional Combo Count Chance': { bucket: 'combo.chance', op: 'ADD' },
  // Relentless Combination's: a hit for each Slash proc and each Bleed tick (its page, ABA-506).
  'chance to increase Melee Combo Counter when Slash Status deals damage': {
    bucket: 'combo.onStatus.bleed',
    op: 'ADD',
  },
  // Target Acquired's: it adds to the weapon's own headshot bonus (its page: the Vectis's 30% is 90%).
  'to Headshot Multiplier': { bucket: 'headshot.damage' },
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
  // Tau adds to base damage as an element does (the wiki's Tau Damage page, ABA-101).
  'Tau Damage': { bucket: 'damage.element.tau' },
  ...byName(PHYSICAL, 'damage.ips'),
};

/** `+N<unit> <stat>`: an amount of it. */
export const FLAT_STATS: Readonly<Record<string, Stat & { readonly unit: string }>> = {
  'Punch Through': { bucket: 'punchThrough', op: 'ADD', unit: '' },
  'Initial Combo': { bucket: 'combo.initial', op: 'ADD', unit: '' },
  'Beam Range': { bucket: 'range', op: 'ADD', unit: 'm' },
  'Combo Duration': { bucket: 'combo.duration', op: 'ADD', unit: 's' },
  'Melee Combo Duration': { bucket: 'combo.duration', op: 'ADD', unit: 's' },
  // Reach's: metres, though the text has no unit (its page).
  Range: { bucket: 'range', op: 'ADD', unit: '' },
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
  // An aura's share for the rest of the squad: the player's own is its "You lose" line (Melee Guidance).
  /^Squadmates gain /,
  // The Cannonades' compat, which mod.ts reads.
  /^Only compatible with Semi-Auto Trigger$/,
];

/** Whole sentences that lock a stat: Acuity's multishot, the Cannonades' fire rate. */
export const LOCKS: Readonly<Record<string, string>> = {
  'Multishot cannot be modified': 'multishot',
  'Fire Rate cannot be modified': 'fireRate',
};
