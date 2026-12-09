import { expect, it } from 'vitest';

import { moduleOf, weaponOf } from '@/testing/library';

import { capacityLabel, capacityUsed } from './capacity';

it('adds up what each slot drains, as its polarity makes it, of twice the max rank', () => {
  const serration = moduleOf('serration');
  expect(
    capacityUsed(weaponOf('soma-prime'), [
      { polarity: 'madurai', equipped: { mod: serration, rank: 10 } },
      { equipped: { mod: serration, rank: 10 } },
      { polarity: 'naramon' },
    ]),
  ).toEqual({ used: 21, total: 60 });
});

it('says what the capacity is over by', () => {
  expect(capacityLabel(74, 76)).toBe('74 of 76');
  expect(capacityLabel(78, 76)).toBe('78 of 76, 2 over');
});
