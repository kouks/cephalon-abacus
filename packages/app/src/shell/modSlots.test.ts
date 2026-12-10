import { expect, it } from 'vitest';

import { SLOT_IDS } from '@/mods/layout';
import { weaponOf } from '@/testing/library';

import { formaOf, polarityOf } from './modSlots';

const felarx = weaponOf('felarx');

it("gives a slot Forma's polarity, or none, over the weapon's own", () => {
  expect(polarityOf(0, felarx, {})).toBe('madurai');
  expect(polarityOf(0, felarx, { 0: 'vazarin' })).toBe('vazarin');
  expect(polarityOf(0, felarx, { 0: 'none' })).toBeUndefined();
  expect(polarityOf('exilus', felarx, { 1: 'naramon' })).toBe('madurai');
});

it("counts a Forma for each slot whose polarity isn't the weapon's own", () => {
  expect(formaOf(SLOT_IDS, felarx, {})).toBe(0);
  expect(formaOf(SLOT_IDS, felarx, { 0: 'madurai', 1: 'naramon', exilus: 'none' })).toBe(2);
});
