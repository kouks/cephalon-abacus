import { describe, expect, it } from 'vitest';

import { add, mod } from '@/testing/build';
import { attackOf, BLAST, measureBuild, simulateBuild } from '@/testing/metrics';

/** Condition Overload at its most: +80% base damage per status type on the target, not on AoE. */
const CONDITION_OVERLOAD = mod('condition-overload', [
  add('damage.conditionOverload', { value: 0.8, times: ['statusType'] }),
]);
const PRESSURE_POINT = mod('pressure-point', [add('damage.base', 1.2)]);

/** The test rifle without procs, and with a forced Bleed. */
const PLAIN = attackOf('normal', { statusChance: 0 });
const BLEEDING = { ...PLAIN, forcedProcs: [{ status: 'bleed', count: 1 }] };

const DUMMY = { id: 'neutral-dummy', level: 1, steelPath: false, modifiers: [] };

/** Statuses that leave the test rifle's hits alone, so only Condition Overload changes them. */
const FIVE = ['knockback', 'corrosion', 'confusion', 'bullet-attractor', 'tesla-chain'];
const onEnemy = (count: number) => ({
  enemy: { ...DUMMY, statuses: Object.fromEntries(FIVE.slice(0, count).map((id) => [id, 1])) },
});

type Setup = {
  readonly count?: number;
  readonly modules?: readonly { readonly id: string }[];
  readonly attacks?: readonly object[];
};

const measured = ({ count = 0, modules = [CONDITION_OVERLOAD], attacks = [PLAIN] }: Setup) =>
  measureBuild({ attacks, modules, scenario: onEnemy(count) });

/** What Condition Overload multiplies a shot by, against the same statuses without it. */
const gainOf = (setup: Setup, without: readonly { readonly id: string }[] = []) =>
  measured(setup).perShot / measured({ ...setup, modules: without }).perShot;

describe('Condition Overload (the wiki’s Condition Overload page, BIBLE §5)', () => {
  it.each([0, 3, 5])('adds 80%% of the base damage for each of %i status types', (count) => {
    expect(gainOf({ count })).toBeCloseTo(1 + 0.8 * count, 12);
  });

  it('adds up with Pressure Point: 1 + 1.2 + 0.8 × 3', () => {
    const both = [CONDITION_OVERLOAD, PRESSURE_POINT];
    expect(gainOf({ count: 3, modules: both }, [PRESSURE_POINT])).toBeCloseTo(4.6 / 2.2, 12);
  });

  it('shows the status types each hit met, and none where nothing counts them', () => {
    expect(measured({ count: 3 }).trace[0]?.statusTypes).toBe(3);
    expect(measured({ count: 3, modules: [] }).trace[0]?.statusTypes).toBeUndefined();
  });

  it('counts a status the scenario puts on the enemy once, as stacks or as DoT stacks', () => {
    const dots = [{ status: 'bleed', tier: 0, count: 2 }];
    const enemy = { ...DUMMY, statuses: { bleed: 1, corrosion: 1 }, dots };
    const { trace } = measureBuild({ modules: [CONDITION_OVERLOAD], scenario: { enemy } });
    expect(trace[0]?.statusTypes).toBe(2);
  });

  it('counts the weapon’s own base, not what an Incarnon evolution adds to it (T-95)', () => {
    const evolution = mod('evolution', [add('base.damage', 100, { op: 'ADD' })]);
    const modules = [CONDITION_OVERLOAD, evolution];
    expect(gainOf({ count: 3, modules }, [evolution])).toBeCloseTo(1 + (0.8 * 3) / 2, 12);
  });

  it('leaves out AoE: slams, heavy slams and explosions', () => {
    expect(gainOf({ count: 3, attacks: [BLAST] })).toBe(1);
  });

  it('is in the seed of the hit’s procs', () => {
    const seedOf = (modules: readonly { readonly id: string }[]) =>
      measured({ count: 3, modules, attacks: [BLEEDING] }).trace[0]?.dots[0]?.seed ?? 0;
    expect(seedOf([CONDITION_OVERLOAD]) / seedOf([])).toBeCloseTo(3.4, 12);
  });
});

describe('Condition Overload in a fight', () => {
  /** Two pellets, each sure to Knockback, whose stacks last 6 s. */
  const PELLETS = { ...PLAIN, multishot: 2, forcedProcs: [{ status: 'knockback', count: 1 }] };

  it('doesn’t count a status for the hit that inflicted it, but does for the next pellet', () => {
    const { trace } = simulateBuild({
      attacks: [PELLETS],
      modules: [CONDITION_OVERLOAD],
      scenario: { duration: 0.1 },
    });
    expect(trace.map(({ pellet, statusTypes }) => [pellet, statusTypes])).toEqual([
      [0, 0],
      [1, 1],
    ]);
  });

  it('deals what evaluate does against the statuses the scenario keeps on the enemy', () => {
    const setup = { attacks: [PLAIN], modules: [CONDITION_OVERLOAD], scenario: onEnemy(3) };
    const { series } = simulateBuild({ ...setup, scenario: { ...onEnemy(3), duration: 0.1 } });
    expect(series.direct[0]).toBeCloseTo(measureBuild(setup).perShot, 9);
  });
});
