import { describe, expect, it } from 'vitest';

import { applyOverride, staleAttacks } from './overrides';

const weapon = {
  id: 'penta',
  ammo: { magazine: 5, reloadTime: 2.5 },
  attacks: [
    { id: 'grenade-impact', fireRate: 1, linkedAttacks: ['grenade-detonation'] },
    { id: 'grenade-detonation', fireRate: 1, range: 4 },
  ],
};

describe('an override (ABA-155)', () => {
  it('merges objects, replaces values and removes a field set to null', () => {
    const patched = applyOverride(weapon, {
      weapon: 'penta',
      reason: 'a test',
      fields: { ammo: { reloadHidesDelay: true } },
      attacks: { 'grenade-detonation': { fireRate: 2, range: null } },
    });
    expect(patched).toEqual({
      id: 'penta',
      ammo: { magazine: 5, reloadTime: 2.5, reloadHidesDelay: true },
      attacks: [weapon.attacks[0], { id: 'grenade-detonation', fireRate: 2 }],
    });
  });

  it('leaves attacks out, and the links to them', () => {
    const patched = applyOverride(weapon, {
      weapon: 'penta',
      reason: 'a test',
      omitAttacks: ['grenade-detonation'],
    });
    expect(patched.attacks).toEqual([{ id: 'grenade-impact', fireRate: 1 }]);
  });

  it('names the attacks it changes that the weapon doesn’t have', () => {
    const override = {
      weapon: 'penta',
      reason: 'a test',
      attacks: { normal: {} },
      omitAttacks: ['x'],
    };
    expect(staleAttacks(weapon, override)).toEqual(['normal', 'x']);
  });
});
