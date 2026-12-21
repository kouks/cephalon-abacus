import type { Assumption } from './assumption';

/** The rules of a hit the wiki doesn't settle: its stats, crits, falloff, armor and shields. */
export const ON_HITS = {
  explosionsNearHead: {
    words: 'Half the explosions of shots aimed at a head take headshot damage bonuses.',
    default: true,
    settled: false,
    test: 'T-102',
    issue: 272,
    bible: '§11',
  },
  /** If not: the field steers the bullet to the head, where the scenario aims it. */
  outsideFieldTriples: {
    words: 'A bullet shot into Magnetize’s field from outside it takes ×3 of its own.',
    default: true,
    settled: false,
    test: 'T-129',
    issue: 499,
    bible: '§11',
  },
  /** (T-91) Paris charges in 0.23 s with +60%. Confirmed: T-10's Paris, and T-91's crossbows. */
  bowFireRateDoubled: {
    words: 'Fire rate bonuses count double on bows and crossbows.',
    default: true,
    settled: true,
    test: 'T-10',
    bible: '§9',
  },
  headcritScalesModded: {
    words: 'A headshot crit multiplies the modded crit multiplier, not the base alone.',
    default: true,
    settled: true,
    test: 'T-4',
    bible: '§7',
  },
  /** Only with headcritScalesModded. */
  headcritScalesFlat: {
    words: 'A headshot crit multiplies flat crit damage too, such as Cold’s.',
    default: true,
    settled: true,
    test: 'T-5',
    bible: '§7',
  },
  /** If not: it is 10% of the base. */
  coldCritDamageAbsolute: {
    words: 'Cold’s +0.1x is added to the crit multiplier.',
    default: true,
    settled: true,
    test: 'T-5',
    bible: '§7',
  },
  procWeightsQuantized: {
    words: 'A proc picks its type by quantized damage, so a type at zero never procs.',
    default: true,
    settled: true,
    test: 'T-14',
    bible: '§6',
  },
  /** And stops at the least. */
  falloffHeadsForZero: {
    words: 'Falloff drops in a line to nothing at its end.',
    default: true,
    settled: true,
    test: 'T-26',
    bible: '§11',
  },
  /** If not: less the number on health. On a Bursa: 7,137, where the other would be 7,207. */
  breakShownInOwnTerms: {
    words: 'A hit that breaks shields shows less what of it the shield took: 5% of the rest.',
    default: true,
    settled: true,
    test: 'T-47',
    bible: '§15',
  },
  /**
   * At most 2,700, as the wiki's Armor page has the level clamp it. If not: from the armor the level
   * gives, and the cap after them. Heavy Gunners at levels 60 and 100 show 111 with Corrosive
   * Projection, where the other would be 83 and 60.
   */
  armorCappedBeforeStrips: {
    words: 'Armor strips work from armor within its limits.',
    default: true,
    settled: true,
    test: 'T-6',
    bible: '§10',
  },
  /**
   * A level 50 Lancer's 553.75 less three Corrosive stacks' 38% is 343.3, so 343. If not, from the
   * whole armor, 553, which leaves 342. A level 50 Lancer's Lanka hits at 0 to 9 stacks, with and
   * without Corrosive Projection, all fit the first, where the second misses 10 of 14 by 2 to 7.
   */
  armorStrippedWithFraction: {
    words: 'Armor strips work from armor with its fraction, rounded down once after.',
    default: true,
    settled: true,
    test: 'T-54',
    bible: '§10',
  },
  /**
   * The wiki's Tau page: 30% with three stacks is 30% × 1.3, not 30% + 30%; forced procs take none.
   * Pavel saw it: 300% with one stack procs as 330%, and a weapon that put 204 Heat stacks on a Shock
   * Eximus put 406 on a Blitz Eximus with 10 Tau stacks, ×2 where adding gives ×1.33 (no fixture).
   */
  tauChanceMultiplied: {
    words: 'Tau’s vulnerability multiplies the status chance a hit brings.',
    default: true,
    settled: true,
    test: 'T-9',
    bible: '§8',
  },
  /**
   * As the wiki's Galvanized Savvy page says. If not, all of them meet the statuses the enemy had
   * before the pull, as its Viral page says. A Hek's first shot on a fresh Lancer shows a white 201,
   * a Viral stack's double, beside white 101s.
   */
  pelletsSeeEarlierProcs: {
    words: 'A trigger pull’s pellets land one at a time, each meeting the procs of those before.',
    default: true,
    settled: true,
    test: 'T-50',
    bible: '§5',
  },
  /**
   * Its base damage takes a MULTIPLY of strength less 1, sourced to the weapon. The wiki says only
   * that its damage "depends on the rank of the weapon's ability". Exalted Umbra Blade's 1,109 is
   * 2,204 at 199%.
   */
  exaltedScalesWithStrength: {
    words: 'An exalted weapon deals × its warframe’s ability strength.',
    default: true,
    settled: true,
    test: 'T-82',
    issue: 115,
    bible: '§13',
  },
  /**
   * The wiki's Condition Overload (Mechanic) page. If not, falloff takes all of the base. A Hek at
   * 24 m with Galvanized Savvy's 2 stacks on one status type shows 82, where the other would show 30.
   */
  gunCOSkipsFalloff: {
    words:
      'Where Condition Overload adds to the damage mods, its part of the base takes no falloff.',
    default: true,
    settled: true,
    test: 'T-74',
    issue: 91,
    bible: '§5',
  },
} as const satisfies Readonly<Record<string, Assumption>>;
