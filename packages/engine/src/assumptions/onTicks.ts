import type { Assumption } from './assumption';

/** The rules of statuses, their ticks and a melee combo the wiki doesn't settle. */
export const ON_TICKS = {
  /**
   * With the flag on, it takes its components' bonuses too. Confirmed not: Aklex with Scorch and Pistol
   * Pestilence ticks 66 Gas, not 144.
   */
  dotsTakeComponentBonuses: {
    words: 'A combined element’s DoT, Gas, takes its own mods alone, as the wiki says.',
    default: false,
    settled: true,
    test: 'T-8',
    bible: '§8',
  },
  /**
   * ⌈D⌉ times, as the wiki's ⌊D⌋ + 1 less a tick at the very end. If not, ⌊D − 1⌋ + 1, as the DoTs
   * that wait a second. With +90% status duration (11.4 s), one Gas proc deals 12 ticks.
   */
  immediateDotsTickToTheEnd: {
    words: 'Electricity and Gas tick every second from the proc while it lasts.',
    default: true,
    settled: true,
    test: 'T-8',
    bible: '§8',
  },
  /**
   * If not, all of it goes on, as on a weak point. Electricity ticks that empty a Crewman's shields
   * show 175 and 6, where all of it would show 53 and 128.
   */
  tickBreakGated: {
    words: 'What is left of a tick that breaks shields goes on to health at 5%, as a hit’s does.',
    default: true,
    settled: true,
    test: 'T-52',
    bible: '§9',
  },
  /**
   * Its seed, the break's hit, ticks (seed + 1) × 0.5 × the bonuses on the enemy's pulse. If not, it
   * brings no +1 of its own. At three Magnetic stacks on a level 100 Crewman, the hit shows 200 and
   * the ticks (200 + 1) × 0.5 × 1.6 = 161.
   */
  breakProcHasOne: {
    words: 'The proc a shield or Overguard break gives is a stack like any other, with its own +1.',
    default: true,
    settled: true,
    test: 'T-49',
    bible: '§8',
  },
  /**
   * (seed × status damage + 1) × the rest. With the flag on, as the wiki's formula has it, (seed + 1) × the rest
   * × status damage. Confirmed not: with Shotgun Elementalist, Arca Plasmor's Toxin ticks 1,426 and
   * 2,284, where the wiki's rule makes them 1,427 and 2,285; Magnetic's break proc too.
   */
  statusDamageOnTheOne: {
    words: 'Status damage multiplies a DoT tick’s seed, not its +1.',
    default: false,
    settled: true,
    test: 'T-55',
    bible: '§8',
  },
  /**
   * As the wiki's Heat page says of Heat ("Heat inherit", a community finding); each stack keeps its
   * own seed and status damage. If not, each stack ticks with its own. In a fight with one weapon
   * whose bonuses don't change, both give the same numbers. Confirmed by T-13's merged Heat pulses.
   */
  pulseTakesFirstBonuses: {
    words: 'Stacks that tick together take the element and faction bonuses of their first.',
    default: true,
    settled: true,
    test: 'T-13',
    bible: '§8',
  },
  /**
   * With one +1. If not, each ticks with its own. Two Bleeds of a white Nikana Prime heavy attack
   * tick 693, one number, where one +1 each gives 694; so do T-15's 3,325 and T-64's 252.
   */
  hitProcsTickAsOne: {
    words: 'A hit’s procs of one status that ticks alone are one stack, their seeds summed.',
    default: true,
    settled: true,
    test: 'T-77',
    issue: 96,
    bible: '§8',
  },
  /** If not, from none. The wiki's Heat page doesn't say; T-57 saw a second Heat start from 17. */
  rampResumesWhereItIs: {
    words: 'A ramping strip, as Heat’s, ramps up again from where armor has come back to.',
    default: true,
    settled: true,
    test: 'T-57',
    bible: '§8',
  },
  /**
   * In their seed, as they keep falloff. If not, they have the seed of a beam that has ramped all the
   * way. The wiki doesn't say; T-59's tapped Kuva Nukor ticks for 34% of its seed, as its hit did.
   */
  beamRampInSeeds: {
    words: 'A beam’s procs keep how far it had ramped up when they hit.',
    default: true,
    settled: true,
    test: 'T-59',
    bible: '§9',
  },
  /**
   * In their seeds. If not, its DoTs are those of a shot at no combo. The wiki doesn't say; T-81 saw
   * a 1.5x Vectis Prime hit's Toxin tick at 500, where 333 is the tick at no combo.
   */
  sniperComboInSeeds: {
    words: 'A sniper rifle’s procs keep its shot combo multiplier, as other final multipliers.',
    default: true,
    settled: true,
    test: 'T-81',
    issue: 113,
    bible: '§4',
  },
  /**
   * T-15 read 47, 37 and 76 at 60% keep 29, 23 and 46, which rounding to the nearest doesn't give.
   * If not, the share as it is: 33 at 60% keeps 19.8, 1x, where rounded up it keeps 20, 2x.
   */
  heavyKeepsWholeCount: {
    words: 'A heavy attack keeps a whole combo count: Heavy Attack Efficiency’s share, rounded up.',
    default: true,
    settled: true,
    test: 'T-15',
    bible: '§12',
  },
  /**
   * T-68: "Any time the combo animation stops, the combo gets reset, heavy animation counts among
   * that so the combo does restart." If not, the combo goes on where the heavy attack broke in. The
   * wiki's Stance page doesn't say.
   */
  heavyRestartsCombo: {
    words: 'The swing after a heavy attack is a stance combo’s first.',
    default: true,
    settled: true,
    test: 'T-68',
    bible: '§12',
  },
  /** The wiki's Melee page doesn't say. If not, a swing can open one while one is up, which renews it. */
  tennokaiOneAtATime: {
    words: 'A Tennokai opportunity can’t open while one is up, and can at once after it.',
    default: true,
    settled: false,
    test: 'T-132',
    issue: 502,
    bible: '§12',
  },
} as const satisfies Readonly<Record<string, Assumption>>;
