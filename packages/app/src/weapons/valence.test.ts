import { expect, it } from 'vitest';

import { weaponOf } from '@/testing/library';

import { carriesValence, withBonusDamage } from './valence';

it('adds the bonus as base damage of its element, a share of the attack’s own', () => {
  const own = { impact: 10, puncture: 30, cold: 10 };
  expect(withBonusDamage(own, undefined)).toBe(own);
  expect(withBonusDamage(own, { element: 'heat', pct: 0.6 })).toEqual({ ...own, heat: 30 });
  expect(withBonusDamage(own, { element: 'cold', pct: 0.25 })).toEqual({ ...own, cold: 22.5 });
});

it('marks a Kuva weapon, and one with a bonus of its own, as carrying one', () => {
  expect(carriesValence(weaponOf('kuva-hek'))).toBe(true);
  expect(carriesValence(weaponOf('kuva-nukor'))).toBe(true);
  expect(carriesValence(weaponOf('felarx'))).toBe(false);
});
