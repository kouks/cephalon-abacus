import { expect, it } from 'vitest';

import { binsOf, quantileOf, runOf } from './runs';

const TIMES = [8, 10, 9, 12, 8.5];

it('takes the nearest rank, as the engine does', () => {
  expect(quantileOf(TIMES, 0.1)).toBe(8);
  expect(quantileOf(TIMES, 0.5)).toBe(9);
  expect(quantileOf(TIMES, 0.9)).toBe(12);
});

it('puts each run in its stretch, the slowest in the last', () => {
  const bins = binsOf(TIMES, 4);
  expect(bins.map(({ runs }) => runs)).toEqual([[0, 4], [2], [1], [3]]);
  expect(bins[3]?.until).toBe(12);
});

it('stands a bin for its median run', () => {
  const times = [8.2, 8, 8.1, 12];
  const bin = binsOf(times, 2)[0];
  expect(bin && runOf(bin, times)).toBe(2);
});

it('keeps runs that all took as long in one bin', () => {
  expect(binsOf([5, 5], 3)[0]?.runs).toEqual([0, 1]);
});
