import { expect, it } from 'vitest';

import { heightOf, leftOf, ticksOf, widthOf } from './time';

it('places a time across the plot, within it', () => {
  expect(leftOf(2.5, 10)).toBe('25.0000%');
  expect(leftOf(-1, 10)).toBe('0.0000%');
  expect(leftOf(12, 10)).toBe('100.0000%');
  expect(widthOf(9, 12, 10)).toBe('10.0000%');
});

it('places a value up the plot, and none on a plot with no most', () => {
  expect(heightOf(3, 4)).toBe('75.0000%');
  expect(heightOf(3, 0)).toBe('0.0000%');
});

it('ticks the axis evenly from its start to its end', () => {
  expect(ticksOf(12, 4)).toEqual([0, 3, 6, 9, 12]);
});
