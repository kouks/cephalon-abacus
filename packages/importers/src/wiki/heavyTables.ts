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

/**
 * A class's second heavy attack, which a heavy attack while sliding does too: the second column of
 * the wiki's Melee page's table, as the first's (ABA-396). T-109 read eight classes' and each fit.
 */
export const SECOND_HEAVY_HITS: Readonly<Record<string, readonly HeavyHit[]>> = {
  'assault-saw': [[6, ['ragdoll']]],
  bayonet: [[5, ['weakened']]],
  'blade-and-whip': [[4, ['lifted']], [4, ['knockdown']], [4]],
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
  gunblade: [[4]],
  'heavy-scythe': [
    [6, ['ragdoll']],
    [6, ['ragdoll']],
  ],
  machete: [[5, ['knockdown']]],
  sparring: [[3], [3], [3], [3, ['bleed']], [3, ['bleed']]],
  tonfa: [
    [2.5, ['bleed']],
    [2.5, ['bleed']],
  ],
  'two-handed-nikana': [
    [3, ['bleed']],
    [3, ['bleed']],
  ],
  warfan: [[5, ['bleed']]],
};

/**
 * A class's second heavy attack's forced procs, where it is one hit of the first's multiplier: the
 * weapon's own heavy attack with them. A class in neither table has none (Exalted weapons).
 */
export const SECOND_HEAVY_PROCS: Readonly<Record<string, readonly string[]>> = {
  claws: ['bleed'],
  fist: ['knockdown'],
  hammer: ['knockdown'],
  'heavy-blade': ['knockdown'],
  nikana: ['bleed'],
  nunchaku: ['knockdown'],
  polearm: ['knockdown'],
  rapier: ['bleed'],
  scythe: ['bleed'],
  staff: ['knockdown'],
  sword: ['knockdown'],
  'sword-and-shield': ['knockdown'],
  whip: ['bleed'],
};
