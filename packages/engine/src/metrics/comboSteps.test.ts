import { describe, expect, it } from 'vitest';

import { add, mod } from '@/testing/build';
import { attackOf, simulateBuild } from '@/testing/metrics';

/** A melee weapon whose combo lasts 5 s. */
const MELEE = { range: 2.9, comboDuration: 5, followThrough: 0.6, stanceClass: 'heavy-blade' };

const initialCombo = (count: number) =>
  mod('initial', [add('combo.initial', count, { op: 'ADD' })]);

type Fight = {
  readonly attack: object;
  readonly combo?: number;
  readonly modules?: readonly { readonly id: string }[];
  readonly scenario: object;
};

/** The combo counter's steps over a fight of one melee attack. */
const comboOf = ({ attack, combo, modules = [], scenario }: Fight) =>
  simulateBuild({
    attacks: [attack],
    weaponChange: { melee: MELEE },
    modules,
    ...(combo === undefined ? {} : { build: { combo } }),
    scenario,
  }).timeline.combo;

/** A heavy attack a second, after a 0.1 s wind-up. */
const HEAVY = attackOf('heavy', {
  trigger: 'charge',
  chargeTime: 0.1,
  afterCharge: 'fireDelay',
  fireRate: 1 / 0.9,
  flags: ['heavy'],
});

describe('the combo counter over a fight, in hits (BIBLE §12, ABA-375)', () => {
  it('falls back to the initial combo when its timer runs out, 5 s after the last hit', () => {
    const steps = comboOf({
      attack: attackOf('normal', { fireRate: 0.1 }),
      combo: 100,
      modules: [initialCombo(20)],
      scenario: { duration: 8 },
    });
    expect(steps).toEqual([
      { t: 0, value: 101 },
      { t: 5, value: 20 },
    ]);
  });

  it('drops at a heavy attack’s spend, then climbs back to the initial combo, 40 hits a second', () => {
    const steps = comboOf({
      attack: HEAVY,
      combo: 120,
      modules: [initialCombo(30)],
      scenario: { duration: 0.95 },
    });
    expect(steps?.slice(0, 3)).toEqual([
      { t: 0, value: 120 },
      { t: 0.1, value: 0 },
      { t: 0.125, value: 1 },
    ]);
    expect(steps).toHaveLength(32);
    expect(steps?.at(-1)).toEqual({ t: 0.85, value: 30 });
  });

  it('steps by the expected count in expected value, and by the hits drawn in a run', () => {
    const fight = (scenario: object) =>
      comboOf({
        attack: attackOf('normal', { fireRate: 2 }),
        modules: [mod('chance', [add('combo.chance', 0.5, { op: 'ADD' })])],
        scenario: { duration: 1.6, ...scenario },
      }) ?? [];
    expect(fight({})).toEqual([
      { t: 0, value: 1.5 },
      { t: 0.5, value: 3 },
      { t: 1, value: 4.5 },
      { t: 1.5, value: 6 },
    ]);
    const drawn = fight({ mode: 'montecarlo', seed: 3, runs: 1, run: 0 });
    expect(drawn.map(({ t }) => t)).toEqual([0, 0.5, 1, 1.5]);
    expect(drawn.every(({ value }) => Number.isInteger(value))).toBe(true);
  });

  it('is absent for a weapon with no counter', () => {
    expect(simulateBuild({ scenario: { duration: 1 } }).timeline.combo).toBeUndefined();
  });
});
