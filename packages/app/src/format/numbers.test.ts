import { describe, expect, it } from 'vitest';

import {
  formatBonus,
  formatDamage,
  formatFlat,
  formatMultiplier,
  formatPartial,
  formatRate,
  formatSeconds,
  formatShare,
  formatShort,
  formatStat,
} from './numbers';

describe('numbers', () => {
  it.each([
    [12_345.4, '12,345'],
    [28.5, '29'],
    [0, '0'],
    [Infinity, 'Unlimited'],
  ])('show %d damage as %s', (damage, text) => {
    expect(formatDamage(damage)).toBe(text);
  });

  it.each([
    [1047.44, '1,047.4'],
    [190, '190.0'],
    [999_999.94, '999,999.9'],
    [27_801_678, '27.8M'],
  ])('show %d damage part of the way as %s', (damage, text) => {
    expect(formatPartial(damage)).toBe(text);
  });

  it.each([
    [2.2, '2.2x'],
    [1, '1x'],
    [0.90625, '0.9063x'],
    [1234.5, '1,234.5x'],
  ])('show a multiplier of %d as %s', (multiplier, text) => {
    expect(formatMultiplier(multiplier)).toBe(text);
  });

  it.each([
    [1.65, '+165%'],
    [0.2849, '+28.5%'],
    [-0.1998, '-20%'],
    [0, '+0%'],
  ])('show a bonus of %d as %s', (bonus, text) => {
    expect(formatBonus(bonus)).toBe(text);
  });

  it.each([
    [3.498, '+3.498'],
    [-0.5, '-0.5'],
  ])('show %d, added as it is, as %s', (value, text) => {
    expect(formatFlat(value)).toBe(text);
  });

  it.each([
    [7.6663, '7.67 s'],
    [20, '20 s'],
  ])('show %d seconds as %s', (seconds, text) => {
    expect(formatSeconds(seconds)).toBe(text);
  });

  it.each([
    [0.285, '28.5%'],
    [1, '100%'],
  ])('show a share of %d as %s', (share, text) => {
    expect(formatShare(share)).toBe(text);
  });

  it.each([
    [50.4199, '50.4'],
    [12, '12'],
  ])('show a stat of %d as %s', (value, text) => {
    expect(formatStat(value)).toBe(text);
  });

  it.each([
    [471_010.4, '471,010'],
    [999_999, '999,999'],
    [1_000_000, '1M'],
    [12_345_678, '12.35M'],
    [2_685_074_576, '2.685B'],
    [0, '0'],
  ])('show a legend’s %d as %s', (value, text) => {
    expect(formatShort(value)).toBe(text);
  });

  it('shows a rate per second', () => {
    expect(formatRate(8.3333)).toBe('8.33/s');
  });
});
