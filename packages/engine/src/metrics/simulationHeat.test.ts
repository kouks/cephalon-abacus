import { describe, expect, it } from 'vitest';

import { attackOf, simulateBuild } from '@/testing/metrics';

/** The test rifle with 100 Heat, sure to proc it on every shot, at the neutral dummy. */
const fightWith = (fireRate: number, duration: number) =>
  simulateBuild({
    attacks: [attackOf('normal', { damage: { heat: 100 }, statusChance: 1, fireRate })],
    scenario: { duration },
  });

/** Each Heat tick: when, how many stacks were on it, and what it dealt. */
const heatOf = ({ ticks }: ReturnType<typeof fightWith>) =>
  ticks
    .filter(({ status }) => status === 'ignite')
    .map(({ t, stacks, damage }) => [t, stacks.length, Math.round(damage * 100) / 100]);

describe('Heat in a fight: one instance a second (BIBLE §8, ABA-79)', () => {
  it('ticks one proc from 1 s after it to 6 s, (100 + 1) × 0.5 each time', () => {
    expect(heatOf(fightWith(0.01, 10))).toEqual([1, 2, 3, 4, 5, 6].map((t) => [t, 1, 50.5]));
  });

  it('adds a later proc to the next tick, with one +1 for both: (200 + 1) × 0.5', () => {
    expect(heatOf(fightWith(0.4, 4.5))).toEqual([
      [1, 1, 50.5],
      [2, 1, 50.5],
      [3, 2, 100.5],
      [4, 2, 100.5],
    ]);
  });

  it('keeps going while procs keep coming, every stack refreshed by the newest', () => {
    const ticks = heatOf(fightWith(0.4, 11.5));
    expect(ticks.map(([t]) => t)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(ticks.at(-1)).toEqual([11, 5, (500 + 1) * 0.5]);
  });
});
