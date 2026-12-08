import { describe, expect, it } from 'vitest';

import type { ModSet } from '@abacus/data/schema/modSet';
import type { Module } from '@abacus/data/schema/module';

import type { Equipped } from './equip';
import { setsWorn } from './sets';

const SET: ModSet = {
  id: 'pair',
  name: 'Pair',
  source: 'https://wiki.warframe.com/w/Set_Mods',
  gameVersion: '44.1.4.1',
  pieces: 2,
  effects: [],
};

const piece = (id: string, set?: string): Equipped => ({
  module: { id, ...(set === undefined ? {} : { set }) } as unknown as Module,
  share: 1,
  rank: 0,
  strength: 1,
});

describe('the sets a build wears (BIBLE §13)', () => {
  const sets = new Map([['pair', SET]]);

  it('count the pieces equipped', () => {
    expect(setsWorn([piece('a', 'pair'), piece('b')], sets)).toEqual([{ set: SET, count: 1 }]);
  });

  it('count no more pieces than the set has', () => {
    const three = [piece('a', 'pair'), piece('b', 'pair'), piece('c', 'pair')];
    expect(setsWorn(three, sets)).toEqual([{ set: SET, count: 2 }]);
  });

  it('leave out a set the library lacks', () => {
    expect(setsWorn([piece('a', 'gone')], sets)).toEqual([]);
  });
});
