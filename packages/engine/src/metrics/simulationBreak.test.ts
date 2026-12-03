import { describe, expect, it } from 'vitest';

import { enemy } from '@abacus/data/testing/fixtures';

import { attackOf, simulateBuild } from '@/testing/metrics';

/** An enemy with 2,400 shields at most, a tick of 10 per Magnetic stack, and health for the fight. */
const SHIELDED = { ...enemy, id: 'shielded', baseShield: 2400, baseHealth: 10_000 };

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
        left: { shield: 50 },
        ...(disrupt > 0 ? { statuses: { disrupt } } : {}),
        ...change,
      },
      duration: 8,
    },
  });

const electricityOf = (ticks: readonly { t: number; status: string; seed: number }[]) =>
  ticks.filter(({ status }) => status === 'tesla-chain').map(({ t, seed }) => [t, seed]);

describe('a break with Magnetic stacks on, in a fight (BIBLE §8, T-49)', () => {
  it('gives a hit of 2 × round(the stacks × the most ÷ 240), then a proc of that seed, at once', () => {
    const { ticks } = fightWith(3);
    expect(ticks.map(({ t, stacks }) => [t, stacks.length])).toEqual([
      [0, 0],
      ...[0, 1, 2, 3, 4, 5].map((t) => [t, 1]),
    ]);
    expect([ticks[0]?.seed, ticks[0]?.damage]).toEqual([60, 60]);
    expect(ticks[1]?.factors.slice(0, 2).map(({ value }) => value)).toEqual([61, 0.5]);
  });

  it('ticks first in the shield gate’s window, 5% of it on health, then in full (T-49)', () => {
    const { ticks } = fightWith(3);
    const gates = ticks.slice(1, 3).map(({ t, factors }) => [t, factors.at(-1)?.value]);
    expect(gates).toEqual([
      [0, 0.05],
      [1, 1],
    ]);
  });

  it('starts in the window if the scenario says the shields just broke', () => {
    const { trace } = fightWith(0, { enemy: { left: {}, broken: ['shield'] } });
    const [first] = trace;
    expect([first?.t, first?.layer, first?.factors.at(-1)?.value]).toEqual([0, 'health', 0.05]);
  });

  it('gives nothing without Magnetic stacks', () => {
    expect(fightWith(0).ticks).toEqual([]);
  });

  it('is a share of the most shields, however few the scenario leaves', () => {
    const { ticks } = fightWith(3, { enemy: { left: { shield: 10 } } });
    expect(ticks[0]?.seed).toBe(60);
  });

  it('counts the Magnetic stacks after the whole shot, of pellets after the break too', () => {
    const magnetic = {
      damage: { impact: 40 },
      multishot: 3,
      forcedProcs: [{ status: 'disrupt', count: 1 }],
    };
    expect(fightWith(0, { attack: magnetic }).ticks[0]?.seed).toBe(60);
  });

  it('comes of a tick that breaks them too, and starts its pulse then', () => {
    const bleeding = {
      damage: { slash: 16 },
      forcedProcs: [{ status: 'bleed', count: 1 }],
    };
    const { ticks } = fightWith(3, { attack: bleeding });
    expect(electricityOf(ticks).map(([t]) => t)).toEqual([1, 1, 2, 3, 4, 5, 6]);
  });
});
