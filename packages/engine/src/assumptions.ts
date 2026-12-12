/** A rule the wiki doesn't settle: what the engine assumes, and the in-game test that decides it. */
export type Assumption = {
  readonly default: boolean;
  /** The in-game test that settles it (BIBLE §16). */
  readonly test: `T-${number}`;
  /** The BIBLE section that states the rule. */
  readonly bible: `§${number}`;
};

/** Every such rule the engine reads. Each is added by the ticket whose code first needs it. */
export const ASSUMPTIONS = {
  /** Fire rate bonuses count double on bows and crossbows (T-91). Paris charges in 0.23 s with +60%. */
  bowFireRateDoubled: { default: true, test: 'T-10', bible: '§9' },
  /** A headcrit multiplies the modded crit multiplier, not the base alone. Confirmed. */
  headcritScalesModded: { default: true, test: 'T-4', bible: '§7' },
  /** It multiplies flat crit damage too, such as Cold's. Only with headcritScalesModded. Confirmed. */
  headcritScalesFlat: { default: true, test: 'T-5', bible: '§7' },
  /** Cold's +0.1x is added to the crit multiplier. If not: it is 10% of the base. Confirmed. */
  coldCritDamageAbsolute: { default: true, test: 'T-5', bible: '§7' },
  /** Procs pick their type by quantized damage, so a type at zero never procs. Confirmed. */
  procWeightsQuantized: { default: true, test: 'T-14', bible: '§6' },
  /** Falloff drops in a line to nothing at its end, and stops at the least. Confirmed. */
  falloffHeadsForZero: { default: true, test: 'T-26', bible: '§11' },
  /**
   * A shield a hit breaks shows the hit less what of it went on, as the shield took it: 5% of the
   * rest. If not: less the number on health. Confirmed on a Bursa: 7,137, where the other would be
   * 7,207.
   */
  breakShownInOwnTerms: { default: true, test: 'T-47', bible: '§15' },
  /**
   * Strips work from armor within its limits, at most 2,700, as the wiki's Armor page has the level
   * clamp it. If not: from the armor the level gives, and the cap after them. Confirmed: Heavy
   * Gunners at levels 60 and 100 show 111 with Corrosive Projection, where the other would be 83 and 60.
   */
  armorCappedBeforeStrips: { default: true, test: 'T-6', bible: '§10' },
  /**
   * Strips work from armor with its fraction, and what they leave is rounded down once: a level 50
   * Lancer's 553.75 less three Corrosive stacks' 38% is 343.3, so 343. If not, from the whole armor,
   * 553, which leaves 342. Confirmed: a level 50 Lancer's Lanka hits at 0 to 9 stacks, with and
   * without Corrosive Projection, all fit the first, where the second misses 10 of 14 by 2 to 7.
   */
  armorStrippedWithFraction: { default: true, test: 'T-54', bible: '§10' },
  /**
   * Tau's vulnerability multiplies the status chance a hit brings (the wiki's Tau page): 30% with
   * three stacks is 30% × 1.3. If not, it adds points: 30% + 30%.
   */
  tauChanceMultiplied: { default: true, test: 'T-9', bible: '§8' },
  /**
   * A combined element's DoT, Gas, takes its components' bonuses too. If not, Gas mods alone, as the
   * wiki says. Confirmed: Aklex with Scorch and Pistol Pestilence ticks 66 Gas, not 144.
   */
  dotsTakeComponentBonuses: { default: false, test: 'T-8', bible: '§8' },
  /**
   * Electricity and Gas tick every second from the proc while it lasts: ⌈D⌉ times, as the wiki's
   * ⌊D⌋ + 1 less a tick at the very end. If not, ⌊D − 1⌋ + 1, as the DoTs that wait a second.
   * Confirmed: with +90% status duration (11.4 s), one Gas proc deals 12 ticks.
   */
  immediateDotsTickToTheEnd: { default: true, test: 'T-8', bible: '§8' },
  /**
   * A trigger pull's pellets land one at a time, and each meets the procs of those before it, as the
   * wiki's Galvanized Savvy page says. If not, all of them meet the statuses the enemy had before the
   * pull, as its Viral page says. Confirmed: a Hek's first shot on a fresh Lancer shows a white 201,
   * a Viral stack's double, beside white 101s.
   */
  pelletsSeeEarlierProcs: { default: true, test: 'T-50', bible: '§5' },
  /**
   * What is left of a tick that breaks shields goes on to health at 5%, as a body hit's does. If not,
   * all of it goes on, as on a weak point. Confirmed: Electricity ticks that empty a Crewman's shields
   * show 175 and 6, where all of it would show 53 and 128.
   */
  tickBreakGated: { default: true, test: 'T-52', bible: '§9' },
  /**
   * The proc a status gives when shields or Overguard break, Magnetic's Electricity, is a stack like
   * any other: its seed, the break's hit, ticks (seed + 1) × 0.5 × the bonuses on the enemy's pulse.
   * If not, it brings no +1 of its own. Confirmed: at three Magnetic stacks on a level 100 Crewman,
   * the hit shows 200 and the ticks (200 + 1) × 0.5 × 1.6 = 161.
   */
  breakProcHasOne: { default: true, test: 'T-49', bible: '§8' },
  /**
   * Status damage multiplies a DoT tick's +1 as well as its seed, as the wiki's formula has it:
   * (seed + 1) × the rest × status damage. If not, it multiplies the seed alone, (seed × status
   * damage + 1) × the rest. Confirmed not: with Shotgun Elementalist, Arca Plasmor's Toxin ticks
   * 1,426 and 2,284, where the wiki's rule makes them 1,427 and 2,285; Magnetic's break proc too.
   */
  statusDamageOnTheOne: { default: false, test: 'T-55', bible: '§8' },
  /**
   * A pulse of stacks that tick together takes the element and faction bonuses of its first stack,
   * as the wiki's Heat page says of Heat ("Heat inherit", a community finding); each stack keeps its
   * own seed and status damage. If not, each stack ticks with its own. In a fight with one weapon
   * whose bonuses don't change, both give the same numbers.
   */
  pulseTakesFirstBonuses: { default: true, test: 'T-13', bible: '§8' },
  /**
   * A hit's procs of one status that ticks alone (Bleed, Toxin) are one stack whose seed is their sum,
   * with one +1. If not, each ticks with its own. Confirmed: two Bleeds of a white Nikana Prime heavy
   * attack tick 693, one number, where one +1 each gives 694; so do T-15's 3,325 and T-64's 252.
   */
  hitProcsTickAsOne: { default: true, test: 'T-77', bible: '§8' },
  /**
   * A strip that ramps, as Heat's does, ramps up again from where it has come back to when a new
   * instance begins while armor is still coming back. If not, from none. The wiki's Heat page doesn't
   * say.
   */
  rampResumesWhereItIs: { default: true, test: 'T-57', bible: '§8' },
  /**
   * A beam's procs keep how far it had ramped up when they hit, in their seed, as they keep falloff.
   * If not, they have the seed of a beam that has ramped all the way. The wiki doesn't say.
   */
  beamRampInSeeds: { default: true, test: 'T-59', bible: '§9' },
  /**
   * A sniper rifle's procs keep its shot combo multiplier in their seeds, as they do the other final
   * multipliers. If not, its DoTs are those of a shot at no combo. The wiki doesn't say; T-81 saw a
   * 1.5x Vectis Prime hit's Toxin tick at 500, where 333 is the tick at no combo.
   */
  sniperComboInSeeds: { default: true, test: 'T-81', bible: '§4' },
  /**
   * An exalted weapon deals × its warframe's ability strength: its base damage takes a MULTIPLY of
   * strength less 1, sourced to the weapon. The wiki says only that its damage "depends on the rank
   * of the weapon's ability". Confirmed: Exalted Umbra Blade's 1,109 is 2,204 at 199%.
   */
  exaltedScalesWithStrength: { default: true, test: 'T-82', bible: '§13' },
  /**
   * A heavy attack keeps a whole count: Heavy Attack Efficiency's share of the combo, rounded up.
   * T-15 read 47, 37 and 76 at 60% keep 29, 23 and 46, which rounding to the nearest doesn't give.
   * If not, the share as it is: 33 at 60% keeps 19.8, 1x, where rounded up it keeps 20, 2x.
   */
  heavyKeepsWholeCount: { default: true, test: 'T-15', bible: '§12' },
  /**
   * The swing after a heavy attack is a stance combo's first. T-68: "Any time the combo animation
   * stops, the combo gets reset, heavy animation counts among that so the combo does restart."
   * If not, the combo goes on where the heavy attack broke in. The wiki's Stance page doesn't say.
   */
  heavyRestartsCombo: { default: true, test: 'T-68', bible: '§12' },
  /**
   * Where Condition Overload's bonuses add to the damage mods, their part of the base takes no range
   * falloff (the wiki's Condition Overload (Mechanic) page). If not, falloff takes all of the base.
   * Confirmed: a Hek at 24 m with Galvanized Savvy's 2 stacks on one status type shows 82, where
   * falloff on all of it would show 30.
   */
  gunCOSkipsFalloff: { default: true, test: 'T-74', bible: '§5' },
  /** Primary Debilitate's base status is either at random. If not, always the first: Blast's Heat. */
  debilitatePicksAtRandom: { default: true, test: 'T-110', bible: '§13' },
} as const satisfies Readonly<Record<string, Assumption>>;

export type Assumptions = Readonly<Record<keyof typeof ASSUMPTIONS, boolean>>;

/** Each flag at its default. */
export const DEFAULT_ASSUMPTIONS = Object.fromEntries(
  Object.entries(ASSUMPTIONS).map(([name, assumption]) => [name, assumption.default]),
) as Assumptions;
