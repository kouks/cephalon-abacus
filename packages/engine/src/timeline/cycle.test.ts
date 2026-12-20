import { describe, expect, it } from 'vitest';

import { add } from '@/testing/build';
import { scheduleOf, shotsPerSecond } from '@/testing/schedule';
import type { Setup } from '@/testing/stats';
import { measure } from '@/testing/stats';

import { cycleOf } from './cycle';
import { firstShotEnds } from './weaponCycle';

const CHARGE = { trigger: 'charge', fireRate: 2, chargeTime: 0.5 };
const BURST = { trigger: 'burst', fireRate: 5, burstCount: 3, burstDelay: 0.061 };
const THROW = { flags: ['canHeadshot', 'canCrit', 'reloadsAfter'] };
const HIDES = {
  ammo: { magazine: 2, reloadStyle: 'magazine', reloadTime: 1, reloadHidesDelay: true },
};

const SPOOL = { shotsToMax: 2, startRate: 0.5, perShot: 0.25 };
const ONE_HIDDEN = { ammo: { ...HIDES.ammo, magazine: 1 } };

const cycleFor = (setup: Setup) => {
  const { weapon, ...built } = measure(setup);
  return cycleOf(weapon, built);
};

describe('a firing mode’s cycle', () => {
  it('is the test rifle’s: 8 shots a second, 45 to a magazine of 45 rounds, 2 s to reload', () => {
    expect(cycleFor({})).toEqual({
      charge: 0,
      burst: { count: 1, delay: 0 },
      delay: 0.125,
      magazine: 45,
      rounds: 45,
      reload: 2,
      hidesDelay: false,
    });
  });

  it.each([
    ['the fire delay', 'fireDelay', 0.5],
    ['nothing, after a reload', 'reload', 0],
    ['nothing at all', 'none', 0],
  ])('waits %s after a charged shot', (_name, afterCharge, delay) => {
    expect(cycleFor({ attack: { ...CHARGE, afterCharge } })).toMatchObject({ charge: 0.5, delay });
  });

  it('fires a burst at its delay, then waits the fire delay', () => {
    expect(cycleFor({ attack: BURST })).toMatchObject({
      burst: { count: 3, delay: 0.061 },
      delay: 0.2,
    });
  });

  it('fires a Mag Burst of the whole magazine, modded, in one burst (ABA-438)', () => {
    const attack = { ...BURST, burstCount: 'magazine' };
    expect(cycleFor({ attack }).burst.count).toBe(45);
    expect(cycleFor({ attack, effects: [add('magazine', 0.3)] }).burst).toEqual({
      count: 58,
      delay: 0.061,
    });
  });

  it('has the modded stats: a faster fire rate, magazine and reload', () => {
    const effects = [add('fireRate', 0.6), add('magazine', 0.3), add('reload', 0.25)];
    expect(cycleFor({ effects })).toMatchObject({ delay: 1 / 12.8, magazine: 58, reload: 1.6 });
  });

  it('reloads after every spear throw, whatever the magazine holds (ABA-436)', () => {
    expect(cycleFor({ attack: THROW })).toMatchObject({ delay: 0.125, magazine: 1, reload: 2 });
  });

  it('has the reload hide the last delay where the weapon says so', () => {
    expect(cycleFor({ weaponChange: HIDES })).toMatchObject({ magazine: 2, hidesDelay: true });
  });

  it.each([
    ['auto', {}, {}],
    ['charge, then the fire delay', { ...CHARGE, afterCharge: 'fireDelay' }, {}],
    ['charge, then a reload', { ...CHARGE, afterCharge: 'reload' }, {}],
    ['burst', BURST, {}],
    ['a spear throw, then a reload', THROW, {}],
    ['a reload that hides the last delay', {}, HIDES],
  ])('fires as many shots a second as the closed form: %s', (_name, attack, weaponChange) => {
    const { weapon, ...built } = measure({ attack, weaponChange });
    const { effectiveFireRate, shootingProportion } = built.rates;
    const events = scheduleOf(cycleOf(weapon, built), 300);
    expect(shotsPerSecond(events)).toBeCloseTo(effectiveFireRate * shootingProportion, 9);
  });

  it.each([
    ['the fire delay, auto', {}, 0.125],
    ['the charge and the fire delay', { attack: { ...CHARGE, afterCharge: 'fireDelay' } }, 1],
    ['the charge and a reload', { attack: { ...CHARGE, afterCharge: 'reload' } }, 2.5],
    ['the burst delay', { attack: BURST }, 0.061],
    ['the delay at its spool-up’s rate', { attack: { spool: SPOOL } }, 1 / 6],
    ['the fire delay and a reload, a throw', { attack: THROW }, 2.125],
    ['the fire delay, where a reload would hide it', { weaponChange: HIDES }, 0.125],
    ['a reload hiding the delay, a magazine of one', { weaponChange: ONE_HIDDEN }, 1],
  ])('lets the weapon go after its first shot with %s (ABA-643)', (_name, setup, at) => {
    expect(firstShotEnds(cycleFor(setup))).toBeCloseTo(at, 12);
  });
});
