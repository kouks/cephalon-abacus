import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { groupSetupOf } from '@/testing/group';
import { attackOf, simulateBuild } from '@/testing/metrics';
import { reachWith } from '@/timeline/spread';

type Fight = { readonly attack: object; readonly xs: readonly number[]; readonly mode: string };

/** One shot sure to proc at the first of some brutes, 10 m away, apart along x, over 7 s. */
const fightOf = ({ attack, xs, mode }: Fight) => {
  const placed = xs.map((x) => ({ id: 'brute', x, y: 10 }));
  const shot = attackOf('normal', { statusChance: 1, fireRate: 0.01, ...attack });
  const group = { placed, targeting: { rule: 'value' } };
  return simulateBuild(groupSetupOf({ attacks: [shot], scenario: { duration: 7, mode, group } }));
};

const takenOf = (result: ReturnType<typeof fightOf>) =>
  must(result.timeline.group, 'A group fight').enemies.map(({ taken }) => taken);

/** What a status's ticks dealt in all, on every enemy. */
const ticked = ({ ticks }: ReturnType<typeof fightOf>, status: string) =>
  ticks
    .filter((tick) => tick.status === status)
    .reduce((sum, { damage, share }) => sum + damage * share, 0);

describe.each(['expected', 'montecarlo'])(
  'Electricity’s and Gas’s pulses in a group, in %s (BIBLE §8, §18)',
  (mode) => {
    it('Electricity ticks on the enemies within 3 m as on its own, and not beyond', () => {
      const result = fightOf({ attack: { damage: { electricity: 10 } }, xs: [0, 2, 4], mode });
      const [, beside, away] = takenOf(result);
      expect(beside?.splash).toBeGreaterThan(0);
      expect(beside?.splash).toBeCloseTo(ticked(result, 'tesla-chain') / 2, 9);
      expect(away).toEqual({ asTarget: 0, splash: 0 });
    });

    it('Gas reaches 3.2 m with two stacks, and not with one', () => {
      const one = fightOf({ attack: { damage: { gas: 10 } }, xs: [0, 3.2], mode });
      const two = fightOf({ attack: { damage: { gas: 10 }, multishot: 2 }, xs: [0, 3.2], mode });
      expect(takenOf(one)[1]).toEqual({ asTarget: 0, splash: 0 });
      expect(takenOf(two)[1]?.splash).toBeCloseTo(ticked(two, 'gas-cloud') / 2, 9);
    });
  },
);

describe('a status’s reach with its stacks (the wiki’s Gas page)', () => {
  const cloud = { reach: 3, grows: { perStack: 0.3, upTo: 6 } };

  it('is 3 m at one stack, 0.3 m more for each after, up to 6 m', () => {
    const reaches = [1, 2, 10].map((stacks) => reachWith(cloud, stacks));
    reaches.forEach((reach, each) => expect(reach).toBeCloseTo([3, 3.3, 5.7][each] ?? 0, 9));
    expect(reachWith({ ...cloud, grows: { perStack: 0.3, upTo: 4 } }, 10)).toBe(4);
  });

  it('stays put without growth, and is none without a reach', () => {
    expect(reachWith({ reach: 3 }, 10)).toBe(3);
    expect(reachWith({}, 10)).toBe(0);
  });
});
