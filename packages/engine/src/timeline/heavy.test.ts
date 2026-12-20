import { describe, expect, it } from 'vitest';

import { add, mod } from '@/testing/build';
import { AOE, attackOf, simulateBuild } from '@/testing/metrics';

/** A melee weapon whose combo lasts 5 s. */
const MELEE = {
  range: 2.9,
  comboDuration: 5,
  followThrough: 0.6,
  stanceClass: 'heavy-blade',
};

type Setup = {
  /** Seconds from one heavy attack to the next. */
  readonly every: number;
  readonly duration: number;
  readonly combo?: number;
  readonly windUp?: number;
  readonly efficiency?: number;
  readonly initial?: number;
  readonly melee?: object;
  readonly heavyKeepsWholeCount?: boolean;
};

const modulesOf = ({ efficiency = 0, initial = 0 }: Setup) => [
  mod('build', [
    add('heavy.efficiency', efficiency, { op: 'ADD' }),
    add('combo.initial', initial, { op: 'ADD' }),
  ]),
];

/** The combo multiplier of each heavy attack of a fight that does nothing else. */
const heaviesOf = (setup: Setup) => {
  const { every, duration, combo, windUp = 0.1, melee = {} } = setup;
  const heavy = attackOf('heavy', {
    trigger: 'charge',
    chargeTime: windUp,
    afterCharge: 'fireDelay',
    fireRate: 1 / (every - windUp),
    flags: ['heavy'],
  });
  const { heavyKeepsWholeCount = false } = setup;
  const { trace } = simulateBuild({
    attacks: [heavy],
    weaponChange: { melee: { ...MELEE, ...melee } },
    modules: modulesOf(setup),
    ...(combo === undefined ? {} : { build: { combo } }),
    scenario: { duration },
    assumptions: { heavyKeepsWholeCount },
  });
  return trace.map((hit) => hit.combo);
};

describe('a heavy attack in a fight (the wiki’s Melee Combo)', () => {
  it('spends the whole count without Heavy Attack Efficiency', () => {
    expect(heaviesOf({ every: 0.2, duration: 0.55, combo: 120 })).toEqual([7, 1, 1]);
  });

  it('keeps Heavy Attack Efficiency’s share: 160 at 40% keeps 64, at 4x', () => {
    const heavies = heaviesOf({ every: 0.2, duration: 0.55, combo: 160, efficiency: 0.4 });
    expect(heavies).toEqual([9, 4, 2]);
  });

  it('keeps its share of 220 at most, where the counter stops: 400 at 50% keeps 110 (ABA-422)', () => {
    const setup = { every: 0.2, duration: 0.35, combo: 400, efficiency: 0.5 };
    expect(heaviesOf(setup)).toEqual([12, 6]);
    expect(heaviesOf({ ...setup, melee: { comboMost: 13 } })).toEqual([13, 7]);
    expect(heaviesOf({ ...setup, combo: 0, initial: 400 })).toEqual([12, 6]);
  });

  it('keeps no more than 90%', () => {
    const heavies = heaviesOf({ every: 0.2, duration: 0.75, combo: 120, efficiency: 1.2 });
    expect(heavies).toEqual([7, 6, 5, 5]);
  });

  it('adds no points of its own: 22 at 90% keeps 19.8, at 1x', () => {
    const heavies = heaviesOf({ every: 0.2, duration: 0.35, combo: 22, efficiency: 0.9 });
    expect(heavies).toEqual([2, 1]);
  });

  it('keeps a whole count, rounded up, if heavyKeepsWholeCount (T-15): 22 at 88% keeps 20', () => {
    const setup = { every: 0.2, duration: 0.35, combo: 22, efficiency: 0.88 };
    expect(heaviesOf({ ...setup, heavyKeepsWholeCount: true })).toEqual([2, 2]);
    expect(heaviesOf(setup)).toEqual([2, 1]);
  });

  it('holds the timer while it winds up: a 1.2 s wind-up on a 1 s combo is still at 7x', () => {
    const melee = { comboDuration: 1 };
    expect(heaviesOf({ every: 2, windUp: 1.2, duration: 1.5, combo: 120, melee })).toEqual([7]);
  });

  it('leaves the timer the time its wind-up held it for', () => {
    const setup = { every: 1.1, windUp: 0.6, duration: 2, combo: 120, efficiency: 0.9 };
    expect(heaviesOf({ ...setup, melee: { comboDuration: 1 } })).toEqual([7, 6]);
  });
});

describe('a glaive’s throw and its recall explosion, its heavy attack (the wiki’s Melee page)', () => {
  it('adds the throw’s point, then the explosion spends the counter: 119 + 1 at 50% keeps 60', () => {
    const throwing = attackOf('throw', { fireRate: 5, linkedAttacks: ['recall'] });
    const recall = attackOf('recall', { shotType: 'aoe', aoe: AOE, flags: ['isAoE', 'heavy'] });
    const { trace } = simulateBuild({
      attacks: [throwing, recall],
      weaponChange: { melee: MELEE },
      modules: modulesOf({ every: 0.2, duration: 0.35, efficiency: 0.5 }),
      build: { combo: 119 },
      scenario: { duration: 0.35 },
    });
    expect(trace.map((hit) => hit.combo)).toEqual([6, 6, 4, 4]);
  });
});

describe('a heavy attack of several hits (the wiki’s Melee page, ABA-90)', () => {
  it('deals each of a dagger’s two hits × the multiplier, and spends the counter once: 80 at 50% keeps 40', () => {
    const first = attackOf('heavy', { fireRate: 5, linkedAttacks: ['second'], flags: ['heavy'] });
    const second = attackOf('second', { flags: ['heavy'] });
    const { trace } = simulateBuild({
      attacks: [first, second],
      weaponChange: { melee: MELEE },
      modules: modulesOf({ every: 0.2, duration: 0.35, efficiency: 0.5 }),
      build: { combo: 80 },
      scenario: { duration: 0.35 },
    });
    const comboOf = ({ factors }: (typeof trace)[number]) =>
      factors.find(({ name }) => name === 'combo')?.value;
    expect(trace.map(comboOf)).toEqual([5, 5, 3, 3]);
  });
});

describe('the initial combo after a heavy attack (the wiki’s Melee Combo)', () => {
  it('without heavy attack efficiency, it takes 3 seconds to rebuild a 7x combo', () => {
    expect(heaviesOf({ every: 3, duration: 3.5, initial: 120 })).toEqual([7, 7]);
    expect(heaviesOf({ every: 2.9, duration: 3.5, initial: 120 })).toEqual([7, 6]);
  });

  it('grows back as slowly once the timer has run out, which only ever lowers the count', () => {
    const melee = { comboDuration: 1 };
    expect(heaviesOf({ every: 2.9, duration: 3.5, initial: 120, melee })).toEqual([7, 6]);
  });

  it('at 50% heavy attack efficiency, it takes 1.5 seconds to rebuild a 7x combo', () => {
    const setup = { duration: 2, initial: 120, efficiency: 0.5 };
    expect(heaviesOf({ ...setup, every: 1.5 })).toEqual([7, 7]);
    expect(heaviesOf({ ...setup, every: 1.4 })).toEqual([7, 6]);
  });

  it('at 90% heavy attack efficiency, it takes only 0.55 seconds to rebuild a 12x combo', () => {
    const setup = { duration: 0.7, initial: 220, efficiency: 0.9 };
    expect(heaviesOf({ ...setup, every: 0.55 })).toEqual([12, 12]);
    expect(heaviesOf({ ...setup, every: 0.5 })).toEqual([12, 11]);
  });
});
