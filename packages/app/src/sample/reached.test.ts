import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { groupExpected, groupMedianRun } from '@/testing/groupRuns';

import { sum } from './dealtIn';
import { reachedIn, reachedParts } from './reached';

const totalOf = ({ direct, dot }: { readonly direct: number; readonly dot: number }) =>
  direct + dot;

describe.each([
  ['a drawn run', groupMedianRun],
  ['expected value', groupExpected],
])('what reached a group’s target and the others, in %s (ABA-600)', (_, fight) => {
  const group = must(fight.timeline.group, 'It fought a group');

  it('is of each enemy what the engine says it took', () => {
    const reached = reachedIn(fight, { from: 0, until: fight.lasted });
    group.enemies.forEach(({ taken }, index) => {
      const own = must(reached[index], 'Each enemy has its own');
      expect(totalOf(own.asTarget)).toBeCloseTo(taken.asTarget, 3);
      expect(totalOf(own.splash)).toBeCloseTo(taken.splash, 3);
    });
  });

  it('stacks to the direct damage of each step', () => {
    const [asTarget, splash] = reachedParts(fight).map(({ values }) => values);
    fight.series.direct.forEach((direct, at) => {
      expect((asTarget?.[at] ?? 0) + (splash?.[at] ?? 0)).toBeCloseTo(direct, 6);
    });
    expect(sum(splash ?? [])).toBeGreaterThan(0);
  });

  it('is of a window the steps that start in it', () => {
    const whole = reachedIn(fight, { from: 0, until: fight.lasted });
    const halves = [
      reachedIn(fight, { from: 0, until: 5 }),
      reachedIn(fight, { from: 5, until: fight.lasted }),
    ];
    const all = (each: typeof whole) =>
      sum(each.map(({ asTarget, splash }) => totalOf(asTarget) + totalOf(splash)));
    expect(sum(halves.map(all))).toBeCloseTo(all(whole), 3);
    expect(all(must(halves[0], 'The first half'))).toBeLessThan(all(whole));
  });
});
