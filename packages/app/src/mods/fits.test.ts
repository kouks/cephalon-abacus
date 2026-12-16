import { expect, it } from 'vitest';

import { moduleOf, weaponOf } from '@/testing/library';
import { felarxRiven } from '@/testing/riven';

import { EMPTY_DRAFT, rivenOfDraft } from './rivenDraft';
import { fits } from './fits';

it('fits a riven to its own weapon, and no other of its class', () => {
  expect(fits(felarxRiven, weaponOf('felarx'))).toBe(true);
  expect(fits(felarxRiven, weaponOf('hek'))).toBe(false);
});

it('fits a riven made for a weapon to its variants, which share its family', () => {
  const draft = { ...EMPTY_DRAFT, positives: [{ stat: 'critChance' as const, value: 1 }] };
  const made = rivenOfDraft(draft, weaponOf('kohm'), { stats: new Map(), name: 'Critatis' });
  if (!made.ok) throw new Error(made.problems.join('\n'));
  expect(made.module.compat.families).toEqual(['kohm']);
  expect(fits(made.module, weaponOf('kuva-kohm'))).toBe(true);
  expect(fits(made.module, weaponOf('felarx'))).toBe(false);
});

it('fits a Cannonade to a weapon whose every firing mode is semi-auto, its Incarnon form’s too (ABA-503)', () => {
  const cannonade = moduleOf('semi-rifle-cannonade');
  expect(fits(cannonade, weaponOf('latron'))).toBe(true);
  expect(fits(cannonade, weaponOf('nagantaka'))).toBe(false);
  expect(fits(cannonade, weaponOf('torid'))).toBe(false);
  expect(fits(moduleOf('semi-pistol-cannonade'), weaponOf('efv-8-mars'))).toBe(false);
});

it('fits Synth Charge to a base magazine of 6 or more, and no smaller (its page, ABA-513)', () => {
  const charge = moduleOf('synth-charge');
  expect(fits(charge, weaponOf('lex'))).toBe(true);
  expect(fits(charge, weaponOf('laetum'))).toBe(true);
  expect(fits(charge, weaponOf('detron'))).toBe(false);
  expect(fits(charge, weaponOf('epitaph'))).toBe(false);
});
