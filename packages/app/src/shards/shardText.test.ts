import { expect, it } from 'vitest';

import { moduleOf } from '@/testing/library';

import { shardTextOf } from './shardText';

it('splits a shard’s bonus from its value, and says when it has none for a weapon', () => {
  expect(shardTextOf(moduleOf('tauforged-crimson-shard-melee-critical-damage'))).toEqual({
    value: '+37.5%',
    bonus: 'Melee Critical Damage',
    more: [],
  });
  expect(shardTextOf(moduleOf('emerald-shard-corrosion-max-stacks'))).toEqual({
    value: '+2',
    bonus: 'Corrosion Max Stacks',
    more: [],
  });
  expect(shardTextOf(moduleOf('violet-shard-primary-electricity')).more).toEqual([
    '+10% more for each Crimson, Azure or Violet shard',
  ]);
  expect(shardTextOf(moduleOf('azure-shard-other'))).toEqual({
    bonus: 'No weapon bonus',
    more: [],
  });
});
