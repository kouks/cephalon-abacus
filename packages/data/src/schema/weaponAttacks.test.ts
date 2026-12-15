import { describe, expect, it } from 'vitest';

import { attack, weapon } from '@/testing/fixtures';

import { weaponSchema } from './weapon';

const melee = { range: 2, comboDuration: 5, followThrough: 0.6, stanceClass: 'sword' };
const attacks = [attack, { ...attack, id: 'second-heavy' }];

describe('the attacks a melee weapon names', () => {
  it.each([
    ['its second heavy attack', { secondHeavy: 'second-heavy' }, true],
    ['a second heavy attack it lacks', { secondHeavy: 'nowhere' }, false],
    ['a slam it lacks', { slam: 'nowhere' }, false],
  ])('with %s', (_name, names, isValid) => {
    const value = { ...weapon, melee: { ...melee, ...names }, attacks };
    expect(weaponSchema.safeParse(value).success).toBe(isValid);
  });
});
