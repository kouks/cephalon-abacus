import { describe, expect, it } from 'vitest';

import type { HitTrace } from '@/trace/hitTrace';
import { add, mod } from '@/testing/build';
import { attackOf, measureBuild, simulateBuild } from '@/testing/metrics';

/** A heavy blade whose combo lasts 5 s, in the test stance's class. */
const MELEE = { range: 2.9, comboDuration: 5, followThrough: 0.6, stanceClass: 'heavy-blade' };

/** One swing a second at attack speed 1: the test stance's neutral combo takes 1 s, then 2 s. */
const SWING = attackOf('normal', { fireRate: 1, ammoCost: 0, statusChance: 0 });

/** A heavy attack that winds up for 0.5 s and takes a second after. */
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

/** The test stance's neutral combo: a 300% swing, then one of two 200% hits and a 100% one. */
const NEUTRAL = { id: 'test-stance', combo: 'neutral' };

type Setup = {
  readonly effects?: readonly object[];
  readonly build?: object;
  readonly duration?: number;
  readonly heavyKeepsWholeCount?: boolean;
  readonly heavyRestartsCombo?: boolean;
};

const setupOf = ({ effects = [], build = {}, duration = 20, ...rest }: Setup) => ({
  attacks: [SWING, HEAVY],
  weaponChange: { melee: MELEE },
  modules: [mod('build', effects)],
  build: { stance: NEUTRAL, ...build },
  scenario: { duration },
  assumptions: { heavyKeepsWholeCount: false, heavyRestartsCombo: true, ...rest },
});

const stanceOf = ({ factors }: HitTrace) => factors.find(({ name }) => name === 'stance')?.value;

describe('a stance combo in a fight (BIBLE §12)', () => {
  const combo = measureBuild(setupOf({})).stance;
  /** Whole combos: the fight ends before the next one starts. */
  const fought = (combos: number, build = {}) =>
    simulateBuild(setupOf({ build, duration: combos * 3 - 0.75 }));

  it('swings the combo’s hits in order, round and round, each swing for its own time', () => {
    const { trace } = fought(2);
    expect(trace.map(stanceOf)).toEqual([3, 2, 2, 1, 3, 2, 2, 1]);
    expect(trace.map(({ t }) => t)).toEqual([0, 1, 1, 1, 3, 4, 4, 4]);
  });

  it('deals what the closed form does, combo by combo, below 2x', () => {
    expect(fought(3).direct).toBeCloseTo(3 * (combo?.perCombo ?? 0), 6);
  });

  it('adds each hit’s points: 12 and a combo’s 3 + 2 × 2 + 1 get the next combo to 2x', () => {
    const { trace } = fought(2, { combo: 12 });
    expect(trace.map((hit) => hit.combo)).toEqual([1, 1, 1, 1, 2, 2, 2, 2]);
  });
});

describe('a melee rotation with a stance (BIBLE §12)', () => {
  const stepsOf = (setup: Setup) =>
    measureBuild(setupOf(setup)).rotation?.steps.map(({ attackId, swing, combo, count }) => [
      attackId,
      swing,
      combo,
      count,
    ]);

  it('swings the combo in order until the count gets to the multiplier: 3, 5, 3, 5, 3, 5', () => {
    expect(stepsOf({ build: { heavyAt: 2 } })).toEqual([
      ['normal', 0, 1, 3],
      ['normal', 1, 1, 3],
      ['heavy', undefined, 2, 1],
    ]);
  });

  it('takes the stance’s seconds a swing, and the heavy attack’s', () => {
    const { rotation } = measureBuild(setupOf({ build: { heavyAt: 2 } }));
    expect(rotation?.cycleTime).toBeCloseTo(3 * 1 + 3 * 2 + 1.5, 12);
  });

  it('goes on where the heavy attack broke in, if not heavyRestartsCombo (T-68)', () => {
    /** 50% kept, whole: from 11, 3 + 5 + 3 gets to 22, which keeps 11 again. */
    const setup = {
      effects: [add('heavy.efficiency', 0.5, { op: 'ADD' })],
      build: { heavyAt: 2 },
      heavyKeepsWholeCount: true,
    };
    expect(stepsOf(setup)).toEqual([
      ['normal', 0, 1, 2],
      ['normal', 1, 1, 1],
      ['heavy', undefined, 2, 1],
    ]);
    /** From 11 at the second swing to 24, from 12 at the first to 20, and from 10 at the first to 21. */
    expect(stepsOf({ ...setup, heavyRestartsCombo: false })).toEqual([
      ['normal', 0, 1, expect.closeTo(4 / 3, 12)],
      ['normal', 1, 1, expect.closeTo(4 / 3, 12)],
      ['heavy', undefined, 2, 1],
    ]);
  });

  it('in a fight deals what the closed form does, cycle by cycle', () => {
    const setup = setupOf({ build: { heavyAt: 2 } });
    const { rotation } = measureBuild(setup);
    const duration = 2 * (rotation?.cycleTime ?? 0) - 0.25;
    const fight = simulateBuild({ ...setup, scenario: { duration } });
    expect(fight.direct).toBeCloseTo(2 * (rotation?.perCycle ?? 0), 6);
    expect(fight.trace.map((hit) => stanceOf(hit) ?? 'heavy')).toEqual([
      ...[3, 2, 2, 1, 3, 2, 2, 1, 3, 2, 2, 1, 'heavy'],
      ...[3, 2, 2, 1, 3, 2, 2, 1, 3, 2, 2, 1, 'heavy'],
    ]);
  });

  it('in a fight starts the combo again after a heavy attack, or goes on, by heavyRestartsCombo', () => {
    const afterHeavy = (heavyRestartsCombo: boolean) => {
      const setup = setupOf({ build: { heavyAt: 2, combo: 1 }, duration: 10, heavyRestartsCombo });
      const trace = simulateBuild(setup).trace.map((hit) => stanceOf(hit) ?? 'heavy');
      return trace[trace.indexOf('heavy') + 1];
    };
    expect([afterHeavy(true), afterHeavy(false)]).toEqual([3, 2]);
  });
});

describe('a stance in its slot, its combo only with the normal attack (BIBLE §12, ABA-374)', () => {
  const run = (setup: Parameters<typeof measureBuild>[0]) => ({
    measured: measureBuild(setup),
    fought: simulateBuild(setup),
  });
  const both = (build: object) => run(setupOf({ build, duration: 6 }));
  /** With no stance at all. */
  const bare = (build: object) => run({ ...setupOf({ duration: 6 }), build });

  it('with no combo swings the firing mode, as with no stance, in evaluate and in a fight', () => {
    const named = both({ stance: { id: 'test-stance' } });
    const none = bare({});
    expect(named.measured.stance).toBeUndefined();
    expect(named.measured.perShot).toBe(none.measured.perShot);
    expect(named.measured.burstDps).toBe(none.measured.burstDps);
    expect(named.fought.direct).toBe(none.fought.direct);
    expect(named.fought.trace.map(stanceOf)).toEqual(none.fought.trace.map(stanceOf));
    expect(named.measured.warnings).toEqual(none.measured.warnings);
  });

  it('with no combo and a heavy rule swings the plain rotation', () => {
    const named = both({ stance: { id: 'test-stance' }, heavyAt: 2 });
    const none = bare({ heavyAt: 2 });
    expect(named.measured.rotation).toEqual(none.measured.rotation);
    expect(named.fought.direct).toBe(none.fought.direct);
  });

  it('with a combo and the heavy attack swings the heavy attack alone, and warns', () => {
    const asked = both({ attackId: 'heavy' });
    const heavy = bare({ attackId: 'heavy' });
    expect(asked.measured.stance).toBeUndefined();
    expect(asked.measured.perShot).toBe(heavy.measured.perShot);
    expect(asked.fought.direct).toBe(heavy.fought.direct);
    expect(asked.fought.trace.map(stanceOf)).toEqual(heavy.fought.trace.map(stanceOf));
    expect(asked.measured.warnings).toContainEqual({
      code: 'comboNeedsNormalAttack',
      stanceId: 'test-stance',
      attackId: 'heavy',
    });
  });

  it('with a combo and the normal attack swings the combo, and says nothing of it', () => {
    const { measured } = both({ attackId: 'normal' });
    expect(measured.stance?.combo).toBe('neutral');
    expect(measured.warnings.map(({ code }) => code)).not.toContain('comboNeedsNormalAttack');
  });
});
