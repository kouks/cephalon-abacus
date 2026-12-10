import { describe, expect, it } from 'vitest';

import { library, moduleOf, weaponOf } from '@/testing/library';

import { emptied, fittingOn, freeSlotFor, type Layout, modulesOf, moved, put } from './layout';

const serration = { moduleId: 'serration', rank: 10 };
const ravage = { moduleId: 'primed-ravage', rank: 10 };
const merciless = { moduleId: 'primary-merciless', rank: 5 };

describe('the mod layout', () => {
  it('lists its modules in slot order, the exilus and arcane last', () => {
    const layout = put(put(put({}, 'arcane', merciless), 3, serration), 0, ravage);
    expect(modulesOf(layout)).toEqual([ravage, serration, merciless]);
    expect(modulesOf(emptied(layout, 3))).toEqual([ravage, merciless]);
  });

  it('moves a mod to an empty slot, or swaps it with the one there', () => {
    const layout: Layout = { 0: serration, 1: ravage };
    expect(moved(layout, 0, 5)).toEqual({ 1: ravage, 5: serration });
    expect(moved(layout, 0, 1)).toEqual({ 0: ravage, 1: serration });
    expect(moved(layout, 4, 1)).toBe(layout);
  });

  it('puts a right-clicked mod in the first free slot, and an arcane in its own', () => {
    const full = Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7].map((slot) => [slot, ravage]));
    expect(freeSlotFor({ 0: serration }, moduleOf('point-strike'))).toBe(1);
    expect(freeSlotFor(full, moduleOf('point-strike'))).toBeUndefined();
    expect(freeSlotFor(full, moduleOf('vigilante-supplies'))).toBe('exilus');
    expect(freeSlotFor({}, moduleOf('primary-merciless'))).toBe('arcane');
    expect(freeSlotFor({ arcane: merciless }, moduleOf('primary-merciless'))).toBeUndefined();
  });

  it('keeps only what fits another weapon', () => {
    const layout: Layout = { 0: serration, 1: { moduleId: 'hornet-strike', rank: 10 } };
    expect(fittingOn(layout, weaponOf('braton'), library)).toEqual({ 0: serration });
  });
});
