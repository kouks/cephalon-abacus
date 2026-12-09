import { expect, it } from 'vitest';

import { barAt, type Bar, barToward } from './series';

const BARS: readonly Bar[] = [0, 0.5, 1].map((t) => ({
  id: String(t),
  t,
  until: t + 0.5,
  label: '',
  segments: [],
}));

it('finds the bar over a moment, or the nearest past either end', () => {
  expect(barAt(BARS, 0.7)?.id).toBe('0.5');
  expect(barAt(BARS, 0.5)?.id).toBe('0.5');
  expect(barAt(BARS, 9)?.id).toBe('1');
  expect(barAt(BARS, -1)?.id).toBe('0');
  expect(barAt([], 1)).toBeUndefined();
});

it('steps to the next bar either way, over a gap', () => {
  const gapped = [BARS[0], BARS[2]].filter((bar) => bar !== undefined);
  expect(barToward(gapped, 0, 0.5)?.id).toBe('1');
  expect(barToward(gapped, 1, 0.5)?.id).toBe('0');
  expect(barToward(gapped, 1, 1.5)?.id).toBe('1');
  expect(barToward(gapped, 0, 0)?.id).toBe('0');
});
