import { describe, expect, it } from 'vitest';

import { enemy } from '@abacus/data/testing/fixtures';

import { attackOf, simulateBuild } from '@/testing/metrics';

/** An enemy with 100 shields, which one hit breaks, and health enough for the fight. */
const SHIELDED = { ...enemy, id: 'shielded', baseShield: 100, baseHealth: 10_000 };

type Change = { readonly attack?: object; readonly enemy?: object };

/** One shot of the test rifle, which never crits, at the enemy with so many Magnetic stacks on it. */
const fightWith = (disrupt: number, { attack = {}, enemy: change = {} }: Change = {}) =>
  simulateBuild({
    attacks: [attackOf('normal', { fireRate: 0.01, statusChance: 0, ...attack })],
    enemies: [SHIELDED],
    scenario: {
      enemy: {
        id: 'shielded',
        level: 1,
        steelPath: false,
        modifiers: [],
        ...(disrupt > 0 ? { statuses: { disrupt } } : {}),
        ...change,
      },
      duration: 8,
    },
  });

const electricityOf = (ticks: readonly { t: number; status: string; seed: number }[]) =>
  ticks.filter(({ status }) => status === 'tesla-chain').map(({ t, seed }) => [t, seed]);

describe('a break with Magnetic stacks on, in a fight (BIBLE §8, T-49)', () => {
  it('gives a hit of the stacks × the most shields ÷ 120, then a proc of that seed, at once', () => {
    const { ticks } = fightWith(3);
    expect(ticks.map(({ t, stacks }) => [t, stacks.length])).toEqual([
      [0, 0],
      ...[0, 1, 2, 3, 4, 5].map((t) => [t, 1]),
    ]);
    expect(ticks[0]?.seed).toBeCloseTo((3 * 100) / 120, 9);
    expect(ticks[0]?.damage).toBeCloseTo(2.5, 6);
    expect(ticks[1]?.factors.slice(0, 2).map(({ value }) => value)).toEqual([
      expect.closeTo(3.5, 9),
      0.5,
    ]);
  });

  it('gives nothing without Magnetic stacks', () => {
    expect(fightWith(0).ticks).toEqual([]);
  });

  it('is a share of the most shields, though the scenario leaves fewer', () => {
    const { ticks } = fightWith(3, { enemy: { left: { shield: 50 } } });
    expect(ticks[0]?.seed).toBeCloseTo(2.5, 9);
  });

  it('counts the Magnetic stacks after the whole shot, of pellets after the break too', () => {
    const magnetic = {
      damage: { impact: 40 },
      multishot: 3,
      forcedProcs: [{ status: 'disrupt', count: 1 }],
    };
    const { ticks } = fightWith(0, { attack: magnetic });
    expect(ticks[0]?.seed).toBeCloseTo((3 * 100) / 120, 9);
  });

  it('comes of a tick that breaks them too, and starts its pulse then', () => {
    const bleeding = {
      damage: { slash: 36 },
      forcedProcs: [{ status: 'bleed', count: 1 }],
    };
    const { ticks } = fightWith(3, { attack: bleeding });
    expect(electricityOf(ticks).map(([t]) => t)).toEqual([1, 1, 2, 3, 4, 5, 6]);
  });
});
