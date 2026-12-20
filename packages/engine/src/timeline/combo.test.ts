import { describe, expect, it } from 'vitest';

import { add, mod } from '@/testing/build';
import { AOE, attackOf, measureBuild, simulateBuild } from '@/testing/metrics';

/** Gram Prime's melee numbers: a combo lasts 5 s. */
const MELEE = {
  range: 2.9,
  comboDuration: 5,
  followThrough: 0.6,
  stanceClass: 'heavy-blade',
};

type Setup = {
  /** Hits a second. */
  readonly rate: number;
  readonly duration: number;
  readonly combo?: number;
  readonly melee?: object;
  readonly modules?: readonly { readonly id: string }[];
  readonly attack?: object;
  readonly distance?: number;
};

/** The combo multiplier of each hit of a fight with a melee weapon. */
const combosOf = ({ rate, duration, combo, melee = {}, modules = [], ...rest }: Setup) => {
  const { trace } = simulateBuild({
    attacks: [attackOf('normal', { fireRate: rate, ...rest.attack })],
    weaponChange: { melee: { ...MELEE, ...melee } },
    modules,
    ...(combo === undefined ? {} : { build: { combo } }),
    scenario: { duration, distance: rest.distance ?? 0 },
  });
  return trace.map((hit) => hit.combo);
};

const repeat = (combo: number, times: number) => Array.from({ length: times }, () => combo);

describe('a melee weapon’s combo in a fight (BIBLE §12)', () => {
  it('climbs a tier every 20 hits: each hit is at the combo before its own point', () => {
    expect(combosOf({ rate: 10, duration: 4.05 })).toEqual([...repeat(1, 20), ...repeat(2, 20), 3]);
  });

  it('starts at the scenario’s count', () => {
    expect(combosOf({ rate: 10, duration: 0.45, combo: 118 })).toEqual([6, 6, 7, 7, 7]);
  });

  it('falls back to none once its timer runs out between hits', () => {
    const melee = { comboDuration: 0.5 };
    expect(combosOf({ rate: 1, duration: 3.5, combo: 120, melee })).toEqual([7, 1, 1, 1]);
  });

  it('never falls back where its duration is endless: the Xoris’s (ABA-440)', () => {
    const melee = { comboDuration: 'endless' };
    expect(combosOf({ rate: 0.1, duration: 25, combo: 120, melee })).toEqual([7, 7, 7]);
  });

  it('falls back to the initial combo, which mods raise: Corrupt Charge’s 30', () => {
    const charge = mod('charge', [add('combo.initial', 30, { op: 'ADD' })]);
    const melee = { comboDuration: 0.5 };
    const combos = combosOf({ rate: 1, duration: 3.5, combo: 120, melee, modules: [charge] });
    expect(combos).toEqual([7, 2, 2, 2]);
  });

  it('stops at 220 hits, where the multiplier is at its most (ABA-422)', () => {
    const { timeline } = simulateBuild({
      attacks: [attackOf('normal', { fireRate: 10 })],
      weaponChange: { melee: MELEE },
      build: { combo: 218 },
      scenario: { duration: 0.45 },
    });
    expect(timeline.combo?.map(({ value }) => value)).toEqual([219, 220]);
  });

  it('gains nothing from hits that miss', () => {
    const attack = { range: 2 };
    expect(combosOf({ rate: 10, duration: 0.35, combo: 19, attack })).toEqual([1, 2, 2, 2]);
    const missed = combosOf({ rate: 10, duration: 0.35, combo: 19, attack, distance: 10 });
    expect(missed).toEqual([1, 1, 1, 1]);
  });

  it('gains a point more with the combo chance, as often as it comes up', () => {
    const chance = mod('chance', [add('combo.chance', 1, { op: 'ADD' })]);
    const combos = combosOf({ rate: 10, duration: 1.05, modules: [chance] });
    expect(combos).toEqual([...repeat(1, 10), 2]);
  });

  it('takes a riven’s negative chance off the combo chance, then off the hits (Pavel, ABA-612)', () => {
    const gains = (value: number, chance = 0) =>
      combosOf({
        rate: 10,
        duration: 2.05,
        modules: [
          mod('riven', [
            add('combo.chance', value, { op: 'ADD' }),
            add('combo.chance', chance, { op: 'ADD' }),
          ]),
        ],
      });
    // Half a point a hit, then 1.5, and none.
    expect(gains(-0.5)).toEqual(repeat(1, 21));
    expect(gains(-0.5, 1)).toEqual([...repeat(1, 14), ...repeat(2, 7)]);
    expect(gains(-1.038)).toEqual(repeat(1, 21));
  });

  it('gains its attack’s points: 4 for a thrown glaive’s hit, none for its explosion (T-64)', () => {
    const throwing = attackOf('throw', {
      fireRate: 10,
      linkedAttacks: ['explosion'],
      comboPoints: 4,
    });
    const explosion = attackOf('explosion', { shotType: 'aoe', aoe: AOE, flags: ['isAoE'] });
    const { trace } = simulateBuild({
      attacks: [throwing, explosion],
      weaponChange: { melee: MELEE },
      scenario: { duration: 2.05 },
    });
    const combos = [1, 2, 3, 4].flatMap((combo) => repeat(combo, 10));
    expect(trace.map((hit) => hit.combo)).toEqual([...combos, 5, 5]);
  });

  it('is none on a gun', () => {
    const { trace } = simulateBuild({ build: { combo: 120 }, scenario: { duration: 0.2 } });
    expect(trace.length).toBeGreaterThan(0);
    expect(trace.every((hit) => hit.combo === undefined)).toBe(true);
  });
});

describe('a melee weapon’s combo in the closed form', () => {
  it('is the scenario’s count for every hit, shown in the trace', () => {
    const { trace } = measureBuild({ weaponChange: { melee: MELEE }, build: { combo: 120 } });
    expect(trace.map((hit) => hit.combo)).toEqual([7]);
  });
});
