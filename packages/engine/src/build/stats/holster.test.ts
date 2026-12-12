import { describe, expect, it } from 'vitest';

import { add } from '@/testing/build';
import { measure } from '@/testing/stats';

const AMMO = { magazine: 45, maxAmmo: 540, reloadStyle: 'magazine', reloadTime: 2 };
/** Tactical Reload at max rank: +20% of the magazine a second while holstered. */
const TACTICAL = add('holsterReload', 0.2, { op: 'ADD' });

const holstered = (setup: Parameters<typeof measure>[0] = {}) =>
  measure({ weaponChange: { ammo: AMMO }, holster: true, ...setup });

describe('reloading while holstered (the wiki’s Reload page)', () => {
  it('is none without a source', () => {
    expect(measure().stats.holsterReload.value).toBe(0);
  });

  it('holsters the weapon for 1 ÷ the rate in place of its reload: 5 s at 20% a second', () => {
    const { stats } = holstered({ effects: [TACTICAL] });
    expect(stats.reloadTime?.value).toBeCloseTo(5, 12);
    expect(stats.reloadTime?.totals.map(({ bucket }) => bucket)).toEqual(['holsterReload']);
    expect(stats.reloadTime?.base).toBe(2);
  });

  it('adds a source to the weapon’s own rate: a speargun’s 33% and Tactical Reload are 53%', () => {
    const own = { ammo: { ...AMMO, holsterReload: 0.33 } };
    const { stats } = holstered({ effects: [TACTICAL], weaponChange: own });
    expect(stats.holsterReload.value).toBeCloseTo(0.53, 12);
    expect(stats.reloadTime?.value).toBeCloseTo(1 / 0.53, 12);
  });

  it('isn’t changed by reload speed, which only the reload it replaces takes', () => {
    const { stats } = holstered({ effects: [TACTICAL, add('reload', 1)] });
    expect(stats.reloadTime?.value).toBeCloseTo(5, 12);
    expect(stats.reloadTime?.base).toBe(1);
  });

  it('reloads as usual with the switch off, or with nothing that reloads it while holstered', () => {
    expect(
      measure({ effects: [TACTICAL], weaponChange: { ammo: AMMO } }).stats.reloadTime?.value,
    ).toBe(2);
    expect(holstered().stats.reloadTime?.value).toBe(2);
  });

  it('leaves an Incarnon form’s swap back alone, as its page says of Vasto’s', () => {
    const form = { flags: ['incarnon'] };
    const { stats } = holstered({ effects: [TACTICAL], attack: form });
    expect(stats.reloadTime?.value).toBe(2);
  });

  it('spends the time between magazines holstered: 45 shots at 8 a second, then 5 s', () => {
    const { rates } = holstered({ effects: [TACTICAL] });
    expect(rates.shootingProportion).toBeCloseTo(45 / (45 + 8 * 5), 12);
  });
});
