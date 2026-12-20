import { describe, expect, it } from 'vitest';

import { must } from '@/assert';
import { moduleSchema } from '@/schema/module';
import type { ModuleAttack } from '@/schema/moduleAttack';
import { weaponSchema } from '@/schema/weapon';
import { module as plain, weapon as fixture } from '@/testing/fixtures';

import { withModuleAttacks } from './moduleAttacks';

const [normal] = fixture.attacks;
const weapon = weaponSchema.parse({
  ...fixture,
  attacks: [
    { ...normal, id: 'shot', linkedAttacks: ['blast'] },
    { ...normal, id: 'blast' },
  ],
});

const withOne = (attack: ModuleAttack) => {
  const module = moduleSchema.parse({ ...plain, attacks: [attack] });
  return withModuleAttacks(weapon, [{ moduleId: module.id }], {
    modules: new Map([[module.id, module]]),
  }).attacks;
};

describe('the attacks a mod gives its weapon (ABA-535)', () => {
  it('are beside the one they are made from, with its damage, where they have an id', () => {
    const attacks = withOne({ from: 'shot', id: 'burst', fireRate: 80, flags: ['augment'] });
    expect(attacks.map(({ id }) => id)).toEqual(['shot', 'blast', 'burst']);
    const burst = must(attacks[2], 'The burst');
    expect(burst).toMatchObject({ damage: weapon.attacks[0]?.damage, fireRate: 80 });
    expect(burst.flags).toContain('augment');
  });

  it('take its place where they have none, and what only it set off goes', () => {
    const attacks = withOne({ from: 'shot', throughBodies: 'all', linkedAttacks: [] });
    expect(attacks).toEqual([
      { ...weapon.attacks[0], throughBodies: 'all', linkedAttacks: [], flags: normal?.flags },
    ]);
  });

  it('are none on a weapon without the attack they are made from', () => {
    expect(withOne({ from: 'other', id: 'burst' })).toEqual(weapon.attacks);
  });
});
