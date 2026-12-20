import { describe, expect, it } from 'vitest';

import { library, moduleOf } from '@/testing/library';

import { arcaneGives, BY_HAND } from './arcaneGives';

const arcanes = [...library.modules.values()].filter(({ kind }) => kind === 'arcane');

const at = (id: string, rank = 5) => {
  const { mark, amount, what } = arcaneGives(moduleOf(id), rank);
  return `${mark}: ${amount ?? '–'} ${what}`;
};

describe('arcaneGives', () => {
  it('gives an amount at full stacks, and at the most a stat gives', () => {
    expect(at('primary-merciless')).toBe('damage: +360% damage');
    expect(at('arcane-tempo')).toBe('speed: +90% fire rate');
    expect(at('primary-blight')).toBe('crit: +144% crit damage');
    expect(at('primary-crux')).toBe('extra: +300% status chance');
    expect(at('melee-retaliation')).toBe('damage: +420% damage');
    expect(at('fractalized-reset')).toBe('speed: +240% reload speed');
    expect(at('arcane-crepuscular')).toBe('crit: +3x crit damage');
    expect(at('arcane-truculence')).toBe('extra: +10 Viral stacks');
  });

  it('gives a multiplier as one, to hundredths', () => {
    expect(at('secondary-surge')).toBe('damage: 8x damage');
    expect(at('secondary-surge', 3)).toBe('damage: 5.67x damage');
  });

  it('gives a stack’s amount where the text names no most', () => {
    expect(at('secondary-enervate')).toBe('crit: +10% crit chance');
    expect(at('melee-crescendo')).toBe('extra: +6 initial combo');
  });

  it('gives what the arcane is for, not its first effect', () => {
    expect(at('conjunction-voltage')).toBe('extra: +120% multishot');
  });

  it('follows the rank', () => {
    expect(at('primary-merciless', 0)).toBe('damage: +60% damage');
  });
});

describe('every arcane in the library', () => {
  it('has an amount, but for Primary Plated Round, whose magazine sets it', () => {
    const without = arcanes.filter((mod) => arcaneGives(mod, 5).amount === undefined);
    expect(without.map(({ id }) => id)).toEqual(['primary-plated-round']);
  });

  it.each(Object.entries(BY_HAND))('%s has its amount by hand as in its text', (id, { amount }) => {
    const text = (moduleOf(id).description ?? []).join(' ');
    const digits = amount?.match(/\d+/)?.[0];
    if (digits !== undefined) expect(text).toMatch(new RegExp(`(^|\\D)${digits}\\D`));
    else expect(text).toMatch(/Infinite Ammo|magazine size/);
  });
});
