import { expect, it } from 'vitest';

import { module } from '@/testing/fixtures';

import { moduleSchema } from './module';

it.each([
  ['as many shares as its module has ranks', 2, true],
  ['too few', 5, false],
])('an effect’s own rank shares: %s', (_name, max, isValid) => {
  const effect = { ...module.effects[0], perRank: [1, 1, 1] };
  const ranked = { ...module, rank: { max, perRank: 'linear' }, effects: [effect] };
  expect(moduleSchema.safeParse(ranked).success).toBe(isValid);
});

it('refuses an effect’s own rank shares on a module without ranks', () => {
  const effect = { ...module.effects[0], perRank: [1] };
  const unranked = Object.fromEntries(Object.entries(module).filter(([key]) => key !== 'rank'));
  expect(moduleSchema.safeParse({ ...unranked, effects: [effect] }).success).toBe(false);
});

it('takes a group to list it under, a slug', () => {
  expect(moduleSchema.safeParse({ ...module, group: 'companion' }).success).toBe(true);
  expect(moduleSchema.safeParse({ ...module, group: 'Companion mods' }).success).toBe(false);
});
