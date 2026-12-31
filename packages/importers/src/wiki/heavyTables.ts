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

/** A heavy hit: × the normal attack, or a pellet of a gunblade's shot, and the statuses it forces. */
export type HeavyHit = readonly [share: number, procs?: readonly string[]];

/**
 * A class's heavy attack's forced procs, where it is one hit, from the wiki's Melee page (BIBLE
 * §12): Lifted on a heavy blade, which the weapon data lacks (Pavel saw it), and Knockdown on a
 * scythe, which the page lacks (ABA-659): Pavel's Melee Afflictions brings a Harmony's 1 Slash to 7,
 * which takes a knockdown.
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
  scythe: ['bleed', 'knockdown'],
  sparring: [],
  staff: ['knockdown'],
  sword: ['lifted'],
  'sword-and-shield': ['knockdown'],
  'two-handed-nikana': ['bleed'],
  whip: ['bleed'],
};

/**
 * A class's second heavy attack, which a heavy attack while sliding does too: the second column of
 * the wiki's Melee page's table, as the first's (ABA-396). T-109 read eight classes' and each fit.
 * A class of one hit has its multiplier, not the weapon's own: T-131's Keratinos showed 5x, not 7x.
 * A class not in it has none (Exalted weapons, glaives).
 */
export const SECOND_HEAVY_HITS: Readonly<Record<string, readonly HeavyHit[]>> = {
  'assault-saw': [[6, ['ragdoll']]],
  bayonet: [[5, ['weakened']]],
  'blade-and-whip': [[4, ['lifted']], [4, ['knockdown']], [4]],
  claws: [[5, ['bleed']]],
  dagger: [[2.5, ['bleed']], [2.5]],
  'dual-daggers': [
    [2.5, ['bleed']],
    [2.5, ['bleed']],
  ],
  'dual-nikanas': [[1, ['lifted']], [2, ['bleed']], [3]],
  'dual-swords': [
    [2.5, ['knockdown']],
    [2.5, ['knockdown']],
  ],
  fist: [[5, ['knockdown']]],
  gunblade: [[4]],
  hammer: [[6, ['knockdown']]],
  'heavy-blade': [[6, ['knockdown']]],
  'heavy-scythe': [
    [6, ['ragdoll']],
    [6, ['ragdoll']],
  ],
  machete: [[5, ['knockdown']]],
  nikana: [[5, ['bleed']]],
  nunchaku: [[5, ['knockdown']]],
  polearm: [[6, ['knockdown']]],
  rapier: [[4.5, ['bleed']]],
  scythe: [[6, ['bleed', 'knockdown']]],
  sparring: [[3], [3], [3], [3, ['bleed']], [3, ['bleed']]],
  staff: [[5, ['knockdown']]],
  sword: [[5, ['knockdown']]],
  'sword-and-shield': [[5, ['knockdown']]],
  tonfa: [
    [2.5, ['bleed']],
    [2.5, ['bleed']],
  ],
  'two-handed-nikana': [
    [3, ['bleed']],
    [3, ['bleed']],
  ],
  warfan: [[5, ['bleed']]],
  whip: [[4.5, ['bleed']]],
};
