import { expect, it } from 'vitest';

import { SLOT_IDS } from '@/mods/layout';
import { library, weaponOf } from '@/testing/library';

import { formaOf, polarityOf, slotStateOf } from './modSlots';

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

it("gives a slot's mod its set, with the pieces the whole build wears and the set's boost", () => {
  const steel = { moduleId: 'sacrificial-steel', rank: 10 };
  const pressure = { moduleId: 'sacrificial-pressure', rank: 10 };
  const options = { weapon: weaponOf('gram'), polarities: {}, library, gains: { byId: new Map() } };
  const alone = slotStateOf(0, { ...options, layout: { 0: steel }, modules: [steel] });
  const both = slotStateOf(0, { ...options, layout: { 0: steel }, modules: [steel, pressure] });
  expect(alone.equipped?.set).toEqual({ equipped: 1, pieces: 2, boost: 0.25 });
  expect(both.equipped?.set).toEqual({ equipped: 2, pieces: 2, boost: 0.25 });
  expect(
    slotStateOf(0, { ...options, layout: { 0: { moduleId: 'serration' } }, modules: [] }),
  ).not.toHaveProperty('equipped.set');
});
