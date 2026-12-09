import { describe, expect, it } from 'vitest';

import { formatUnit } from './units';

describe('units', () => {
  it.each([
    [0.285, 'percent', '28.5%'],
    [12.25, 'metre', '12.3 m'],
    [1.5, 'second', '1.5 s'],
    [2.2, 'multiplier', '2.2x'],
    [0.5, 'perSecond', '0.5/s'],
    [1234, 'count', '1,234'],
  ] as const)('show %d as %s: %s', (value, unit, text) => {
    expect(formatUnit(value, unit)).toBe(text);
  });
});
