import { describe, expect, it } from 'vitest';

import type { HitTrace } from '@/trace/hitTrace';
import { add, mod } from '@/testing/build';
import { AOE, attackOf, measureBuild, simulateBuild } from '@/testing/metrics';

/** A melee weapon whose combo lasts 5 s. */
const MELEE = { range: 2.9, comboDuration: 5, followThrough: 0.6, stanceClass: 'heavy-blade' };

/** Two swings a second, and a heavy attack that winds up for 0.5 s and takes a second after. */
const SWING = attackOf('normal', { fireRate: 2, ammoCost: 0, statusChance: 0 });
const HEAVY = attackOf('heavy', {
  damage: { impact: 90, puncture: 90, slash: 120 },
  trigger: 'charge',
  chargeTime: 0.5,
  afterCharge: 'fireDelay',
  fireRate: 1,
  ammoCost: 0,
  statusChance: 0,
  flags: ['canHeadshot', 'heavy'],
});

/** A glaive's throw, and its recall explosion, its heavy attack. */
const THROW = attackOf('throw', {
  fireRate: 1,
  ammoCost: 0,
  statusChance: 0,
  linkedAttacks: ['recall'],
});
const RECALL = attackOf('recall', {
  shotType: 'aoe',
  aoe: AOE,
  ammoCost: 0,
  statusChance: 0,
  flags: ['isAoE', 'heavy'],
});

/** A second heavy attack, a third of the first, that winds up for a second (ABA-396). */
const SECOND = attackOf('second-heavy', {
  damage: { impact: 30, puncture: 30, slash: 40 },
  trigger: 'charge',
  chargeTime: 1,
  afterCharge: 'fireDelay',
  fireRate: 1,
  ammoCost: 0,
  statusChance: 0,
  flags: ['canHeadshot', 'heavy'],
});
const TWO_HEAVIES = { attacks: [SWING, HEAVY, SECOND], melee: { secondHeavy: 'second-heavy' } };

const BLOOD_RUSH = add('crit.chanceCombo', { value: 0.4, times: ['comboTier'] });

type Setup = {
  readonly attacks?: readonly object[];
  readonly effects?: readonly object[];
  readonly build?: object;
  readonly duration?: number;
  readonly heavyKeepsWholeCount?: boolean;
  readonly melee?: object;
};

const setupOf = ({ attacks = [SWING, HEAVY], effects = [], build = {}, ...rest }: Setup) => ({
  attacks,
  weaponChange: { melee: { ...MELEE, ...rest.melee } },
  modules: [mod('build', effects)],
  build: { heavyAt: 3, ...build },
  scenario: { duration: rest.duration ?? 20 },
  assumptions: { heavyKeepsWholeCount: rest.heavyKeepsWholeCount ?? false },
});

const rotationOf = (setup: Setup = {}) => {
  const { rotation, byAttack, warnings } = measureBuild(setupOf(setup));
  return { rotation, byAttack, warnings };
};

const stepsOf = (setup: Setup = {}) =>
  rotationOf(setup).rotation?.steps.map(({ attackId, combo, count }) => [attackId, combo, count]);

const isHeavy = ({ factors }: HitTrace) => factors.some(({ name }) => name === 'combo');

/** What a hit dealt, its types' damage together. */
const totalOf = (perType: HitTrace['perType']) =>
  [...perType.values()].reduce((sum, value) => sum + value, 0);

describe('a melee rotation in closed form (BIBLE §12)', () => {
  it('swings until the count gets to the multiplier, then a heavy attack at it', () => {
    expect(stepsOf()).toEqual([
      ['normal', 1, 20],
      ['normal', 2, 20],
      ['heavy', 3, 1],
    ]);
  });

  it('takes the swings’ time and the heavy attack’s, wind-up and all: 40 × 0.5 + 1.5 s', () => {
    expect(rotationOf().rotation?.cycleTime).toBeCloseTo(21.5, 12);
  });

  it('deals the swings and a heavy attack at 3x, per cycle and per second', () => {
    const { rotation, byAttack } = rotationOf();
    const [swing, heavy] = byAttack;
    const perCycle = 40 * (swing?.perShot ?? 0) + 3 * (heavy?.perShot ?? 0);
    expect(rotation?.perCycle).toBeCloseTo(perCycle, 9);
    expect(rotation?.dps).toBeCloseTo(perCycle / 21.5, 9);
  });

  it('names the heavy attack’s combo factor in its trace', () => {
    const heavy = rotationOf().rotation?.steps.at(-1);
    const factor = heavy?.trace[0]?.factors.find(({ name }) => name === 'combo');
    expect(factor?.value).toBe(3);
  });

  it('climbs back from what Heavy Attack Efficiency keeps', () => {
    const efficient = [add('heavy.efficiency', 0.5, { op: 'ADD' })];
    expect(stepsOf({ effects: efficient })).toEqual([
      ['normal', 2, 20],
      ['heavy', 3, 1],
    ]);
  });

  it('keeps its share of 220 at most, where the counter stops: 90% is 198, at 10x (ABA-422)', () => {
    const attacks = [{ ...SWING, comboPoints: 30 }, HEAVY];
    const effects = [add('heavy.efficiency', 0.9, { op: 'ADD' })];
    for (const heavyAt of [12, 13]) {
      expect(stepsOf({ attacks, effects, build: { heavyAt } })).toEqual([
        ['normal', 10, 1],
        ['heavy', 12, 1],
      ]);
    }
  });

  it('climbs faster with the combo chance: 2 points a swing at 100%', () => {
    const chance = [add('combo.chance', 1, { op: 'ADD' })];
    expect(stepsOf({ effects: chance })).toEqual([
      ['normal', 1, 10],
      ['normal', 2, 10],
      ['heavy', 3, 1],
    ]);
  });

  it('climbs at the chance left to gain: half the points at −50%, as a fight does (ABA-612)', () => {
    const gain = (value: number) => [add('combo.chance', value, { op: 'ADD' })];
    expect(stepsOf({ effects: gain(-0.5) })).toEqual([
      ['normal', 1, 40],
      ['normal', 2, 40],
      ['heavy', 3, 1],
    ]);
    expect(rotationOf({ effects: gain(-1.038) }).rotation).toBeUndefined();
  });

  it('climbs with a companion’s hits too, which a riven’s negative chance leaves alone', () => {
    const tandem = [
      add('combo.perSecond', 4, { op: 'ADD' }),
      add('combo.chance', -1.038, { op: 'ADD' }),
    ];
    const { rotation } = rotationOf({ effects: tandem });
    const swings = rotation?.steps.filter(({ attackId }) => attackId === 'normal') ?? [];
    expect(swings.reduce((sum, { count }) => sum + count, 0)).toBe(20);
  });

  it('climbs with a companion’s hits too: 4 a second is 2 more a swing, so 14 swings (ABA-534)', () => {
    const tandem = add('combo.perSecond', 4, { op: 'ADD' });
    const { rotation } = rotationOf({ effects: [tandem] });
    const swings = rotation?.steps.filter(({ attackId }) => attackId === 'normal') ?? [];
    expect(swings.reduce((sum, { count }) => sum + count, 0)).toBe(14);
  });

  it('climbs by its swing’s points: 2 a slide (T-64)', () => {
    const slide = { ...SWING, comboPoints: 2 };
    expect(stepsOf({ attacks: [slide, HEAVY] })).toEqual([
      ['normal', 1, 10],
      ['normal', 2, 10],
      ['heavy', 3, 1],
    ]);
  });

  it('does a heavy attack every time where the initial combo is at the multiplier', () => {
    const initial = [add('combo.initial', 30, { op: 'ADD' })];
    expect(stepsOf({ effects: initial, build: { heavyAt: 2 } })).toEqual([['heavy', 2, 1]]);
  });

  it('throws a glaive for its heavy attack: the throw’s point is kept with the count', () => {
    const efficient = [add('heavy.efficiency', 0.5, { op: 'ADD' })];
    expect(stepsOf({ attacks: [SWING, THROW, RECALL], effects: efficient })).toEqual([
      ['normal', 2, 20],
      ['throw', 3, 1],
    ]);
  });

  it('keeps the throw’s point: at 90%, whole, 41 keeps 37, and 3 swings get back to 40', () => {
    const efficient = [add('heavy.efficiency', 0.9, { op: 'ADD' })];
    const setup = {
      attacks: [SWING, THROW, RECALL],
      effects: efficient,
      heavyKeepsWholeCount: true,
    };
    expect(stepsOf(setup)).toEqual([
      ['normal', 2, 3],
      ['throw', 3, 1],
    ]);
  });

  it('warns, and has none, where the firing mode can’t swing into a heavy attack', () => {
    const { rotation, warnings } = rotationOf({ build: { attackId: 'heavy' } });
    expect(rotation).toBeUndefined();
    expect(warnings).toContainEqual({ code: 'noRotation', attackId: 'heavy' });
  });

  it('alternates two heavy attacks, half the cycles each, and their time (ABA-396)', () => {
    expect(stepsOf(TWO_HEAVIES)).toEqual([
      ['normal', 1, 20],
      ['normal', 2, 20],
      ['heavy', 3, 0.5],
      ['second-heavy', 3, 0.5],
    ]);
    expect(rotationOf(TWO_HEAVIES).rotation?.cycleTime).toBeCloseTo(20 + (1.5 + 2) / 2, 12);
  });

  it('has none where the scenario doesn’t ask', () => {
    const { rotation, warnings } = measureBuild({
      attacks: [SWING, HEAVY],
      weaponChange: { melee: MELEE },
    });
    expect(rotation).toBeUndefined();
    expect(warnings.map(({ code }) => code)).not.toContain('noRotation');
  });
});

describe('a melee rotation in a fight deals what the closed form does, cycle by cycle', () => {
  /** Whole cycles: the last heavy attack lands a second before its cycle ends, the next swing as it does. */
  const fought = (setup: Setup, cycles: number) => {
    const rotation = rotationOf(setup).rotation;
    const duration = cycles * (rotation?.cycleTime ?? 0) - 0.25;
    return { rotation, fight: simulateBuild(setupOf({ ...setup, duration })) };
  };

  it('from none: two cycles', () => {
    const { rotation, fight } = fought({}, 2);
    expect(fight.direct).toBeCloseTo(2 * (rotation?.perCycle ?? 0), 6);
    expect(fight.trace.filter(isHeavy).map(({ combo }) => combo)).toEqual([3, 3]);
  });

  it('with Blood Rush, Heavy Attack Efficiency and the combo chance', () => {
    const effects = [
      BLOOD_RUSH,
      add('heavy.efficiency', 0.5, { op: 'ADD' }),
      add('combo.chance', 0.5, { op: 'ADD' }),
    ];
    const { rotation, fight } = fought({ effects, build: { heavyAt: 4, combo: 30 } }, 2);
    expect(rotation?.steps.map(({ combo, count }) => [combo, count])).toEqual([
      [2, 7],
      [3, 13],
      [4, 1],
    ]);
    expect(fight.direct).toBeCloseTo(2 * (rotation?.perCycle ?? 0), 6);
  });

  it('where its cycles go round two counts: 14 and 13 swings', () => {
    const effects = [
      add('heavy.efficiency', 0.5, { op: 'ADD' }),
      add('combo.chance', 0.5, { op: 'ADD' }),
    ];
    const { rotation, fight } = fought({ effects, build: { combo: 20 } }, 2);
    expect(rotation?.steps[0]?.count).toBeCloseTo(13.5, 9);
    expect(fight.direct).toBeCloseTo(2 * (rotation?.perCycle ?? 0), 6);
  });

  it('with the initial combo grown back before each heavy attack', () => {
    const effects = [add('combo.initial', 30, { op: 'ADD' })];
    const { rotation, fight } = fought({ effects, build: { heavyAt: 2 } }, 2);
    expect(rotation?.cycleTime).toBeCloseTo(1.5, 12);
    expect(fight.direct).toBeCloseTo(2 * (rotation?.perCycle ?? 0), 6);
  });

  it('with two heavy attacks, one after the other (ABA-396)', () => {
    const { rotation, fight } = fought(TWO_HEAVIES, 2);
    const [first, second] = fight.trace.filter(isHeavy).map(({ perType }) => totalOf(perType));
    expect(first).toBeCloseTo(3 * (second ?? 0), 6);
    expect(fight.direct).toBeCloseTo(2 * (rotation?.perCycle ?? 0), 6);
  });

  it('with a glaive’s throw for its heavy attack', () => {
    const efficient = [add('heavy.efficiency', 0.5, { op: 'ADD' })];
    const setup = { attacks: [SWING, THROW, RECALL], effects: efficient, build: { combo: 20.5 } };
    const { rotation, fight } = fought(setup, 2);
    expect(fight.direct).toBeCloseTo(2 * (rotation?.perCycle ?? 0), 6);
  });

  it('with a glaive’s throw whose point the count keeps, whole', () => {
    const efficient = [add('heavy.efficiency', 0.9, { op: 'ADD' })];
    const attacks = [SWING, THROW, RECALL];
    const setup = { attacks, effects: efficient, build: { combo: 37 }, heavyKeepsWholeCount: true };
    const { rotation, fight } = fought(setup, 3);
    expect(fight.direct).toBeCloseTo(3 * (rotation?.perCycle ?? 0), 6);
  });
});
