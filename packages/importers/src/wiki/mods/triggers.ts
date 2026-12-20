/** The words of a mod's or arcane's text about when and where its stats apply (ABA-159, ABA-160). */

/**
 * `On <event>:` and `While <state>:` headers: the trigger of the lines under them. A status's is
 * `On <type> Status Effect:`.
 */
export const TRIGGERS: Readonly<Record<string, string>> = {
  Kill: 'onKill',
  /** Shotgun Vendetta's: the build says when it kills, so the 5 m is the player's to keep (ABA-291). */
  'shotgun kill within 5m of target': 'onKill',
  Headshot: 'onHeadshot',
  'Weak Point Hit': 'onWeakPointHit',
  'Weak Point Kill': 'onWeakPointKill',
  'Critical Hit': 'onCrit',
  Reload: 'onReload',
  'Melee Kill': 'onMeleeKill',
  'Primary Weapon Kill': 'onPrimaryKill',
  /** Arcane Strike's, which any hit meets: the weapon's own are what a fight has (ABA-344). */
  Hit: 'onHit',
  'Finisher Kill': 'onFinisherKill',
  'Wall Latch': 'onWallLatch',
  Damaged: 'onDamaged',
  Roll: 'onRoll',
  'Ability Cast': 'onAbilityCast',
  /** Holster Amp's: swapping to the weapon (its page: on the swap animation's end). */
  Equip: 'onWeaponSwap',
  /** Spring-Loaded Blade's: a status of any type. */
  'Status Effect': 'onStatus',
  'Overshields Active': 'whileOvershields',
  'Buffing Ally Warframes': 'whileBuffingAllies',
};

/** What a stat reaches: the slots its module fits and the attacks it applies to (ABA-160). */
export type Target = {
  readonly slots: readonly string[];
  readonly attackTags: readonly string[];
  readonly exceptTags?: readonly string[];
};

const ONLY = (slot: string): Target => ({ slots: [slot], attackTags: [slot] });

/** `to Primary Weapons` and the like, longest first, so the one with an exception wins. */
export const TARGETS: readonly (readonly [string, Target])[] = [
  [
    ' to Primary Weapons (Excludes Shotguns)',
    { slots: ['primary'], attackTags: ['primary'], exceptTags: ['shotgun'] },
  ],
  [
    ' to Primary and Secondary weapons',
    { slots: ['primary', 'secondary'], attackTags: ['primary', 'secondary', 'universalDamage'] },
  ],
  [' to Primary Weapons', ONLY('primary')],
  [' on Secondary Weapon', ONLY('secondary')],
  [' to Pistols', ONLY('secondary')],
  [' to Melee Weapons', ONLY('melee')],
  [' to Shotguns', { slots: ['primary'], attackTags: ['shotgun'] }],
  [' to Sniper Rifles', { slots: ['primary'], attackTags: ['sniper'] }],
];
