import { describe, expect, it } from 'vitest';

import { enemy } from '@abacus/data/testing/fixtures';

import { attackOf, measureBuild } from '@/testing/metrics';

/** 2,400 shields at most: a tick of 10 per Magnetic stack, so a hit of 60 at three. */
const SHIELDED = { ...enemy, id: 'shielded', baseShield: 2400, baseHealth: 10_000 };

const measureWith = (change: object) =>
  measureBuild({
    attacks: [attackOf('normal', { statusChance: 0 })],
    enemies: [SHIELDED],
    scenario: {
      enemy: {
        ...{ id: 'shielded', level: 1, steelPath: false, modifiers: [] },
        statuses: { disrupt: 3 },
        ...change,
      },
    },
  });

const breaksOf = (change: object) => measureWith(change).byAttack[0]?.breaks ?? [];

const shownOn = (dealt: readonly { layer: string; shown?: number }[]) =>
  dealt.map(({ layer, shown }) => [layer, shown]);

describe('what evaluate shows of a break with Magnetic on (BIBLE §8, T-49)', () => {
  const [shields] = breaksOf({ broken: ['shield'] });

  it('is the hit, in full on health: 2 × round(3 × 2,400 ÷ 240) = 60', () => {
    expect([shields?.layer, shields?.status]).toEqual(['shield', 'disrupt']);
    expect(shields?.hit.damage).toBe(60);
    expect(shownOn(shields?.hit.applied.dealt ?? [])).toEqual([['health', 60]]);
  });

  it('is its proc’s first tick in the gate’s window: 61 × 0.5 = 30.5, × 2.5 on the shields', () => {
    expect(shownOn(shields?.first.applied.dealt ?? [])).toEqual([
      ['shield', Math.round(76.25) - Math.round(76.25 * 0.05)],
      ['health', Math.round(30.5 * 0.05)],
    ]);
  });

  it('is its later ticks in full on health, six of them with no status duration', () => {
    expect(shields?.tick.damage).toBeCloseTo(30.5, 5);
    expect(shields?.tick.layer).toBe('health');
    expect(shields?.ticks).toBe(6);
  });

  it('is nothing if the scenario says nothing broke, or there is no Magnetic', () => {
    expect(breaksOf({})).toEqual([]);
    expect(breaksOf({ broken: ['shield'], statuses: {} })).toEqual([]);
  });
});
