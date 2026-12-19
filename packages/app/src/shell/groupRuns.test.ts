import { expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { groupRuns, groupWithDead } from '@/testing/groupRuns';

import { clearedWords, notClearedOf } from './groupRuns';

const spread = must(groupRuns.spread, 'Monte Carlo has a spread');

/** Runs that left this many of the 18 standing, none of them cleared in 2 s each. */
const wordsFor = (left: readonly number[]) => {
  const each = left.map((standing) => ({
    damage: 1,
    lasted: 2,
    died: 18 - standing,
    ...(standing === 0 && { timeToKill: 2 }),
  }));
  return clearedWords(
    { spread: { ...spread, runs: left.length, each }, timeline: {} },
    groupWithDead(0),
    2,
  );
};

it('says how many runs cleared a group, and how many enemies the rest left (ABA-598)', () => {
  expect(wordsFor([0, 0])).toBe('All cleared');
  expect(wordsFor([0, 0, 2])).toBe('2 cleared · 1 left 2 standing at 2 s');
  expect(wordsFor([0, 2, 1])).toBe('1 cleared · 2 left 1 or 2 standing at 2 s');
  expect(wordsFor([6, 3, 4])).toBe('None cleared · every run left 3 to 6 standing at 2 s');
});

it('says how the one fight ended in expected value', () => {
  const [timeline, left] = [{}, groupWithDead(15)];
  expect(clearedWords({ timeline, timeToKill: 8.42 }, left, 10)).toBe('Cleared in 8.42 s');
  expect(clearedWords({ timeline }, left, 10)).toBe('3 left standing at 10 s');
});

it('picks the middle of the runs that didn’t clear by their dead', () => {
  const each = [12, 18, 17, 15].map((died) => ({
    damage: 1,
    lasted: 2,
    died,
    ...(died === 18 && { timeToKill: 1 }),
  }));
  expect(notClearedOf({ ...spread, each })).toEqual({ runs: [2, 3, 0], middle: 3 });
});
