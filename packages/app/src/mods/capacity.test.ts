import { expect, it } from 'vitest';

import { moduleOf, weaponOf } from '@/testing/library';

import { capacityLabel, capacityUsed, STANCE_CAPACITY } from './capacity';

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

it('has 10 more where a named stance is in its slot (ABA-383)', () => {
  expect(capacityUsed(weaponOf('gram-prime'), [], STANCE_CAPACITY)).toEqual({ used: 0, total: 70 });
});
