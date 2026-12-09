import { expect, it } from 'vitest';

import { moduleOf } from '@/testing/library';
import { felarxRiven } from '@/testing/riven';

import { marksOf, materialOf } from './cards';

it('looks as a riven, its family or its rarity, and common if it has none', () => {
  expect(materialOf(felarxRiven)).toBe('riven');
  expect(materialOf(moduleOf('galvanized-chamber'))).toBe('galvanized');
  expect(materialOf(moduleOf('primed-cryo-rounds'))).toBe('legendary');
  expect(materialOf(moduleOf('roar'))).toBe('common');
});

it('marks the first of a count', () => {
  expect(marksOf(5, 3)).toEqual([true, true, true, false, false]);
});
