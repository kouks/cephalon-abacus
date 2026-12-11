import { describe, expect, it } from 'vitest';

import { add, mod, SERRATION } from '@/testing/build';
import { compose, perType } from '@/testing/composition';
import { measure } from '@/testing/stats';

import { quantizeCritMultiplier } from './critMultiplier';

/** 2x as the game stores it. */
const TWO = (256 * 32) / 4095;
const added = (bucket: string, value: number) => add(bucket, value, { op: 'ADD' });

/** An Incarnon evolution's "Increase Base …": it adds to the base, which mods then multiply (ABA-277). */
describe('base bonuses', () => {
  it.each([
    ['critChance', 'base.critChance', 0.1, 'crit.chance', 1.5, 0.3 * 2.5],
    ['critMultiplier', 'base.critMultiplier', 0.4, 'crit.damage', 1.2, 0],
    ['statusChance', 'base.statusChance', 0.1, 'status.chance', 0.9, 0.2 * 1.9],
    ['multishot', 'base.multishot', 1, 'multishot', 0.9, 2 * 1.9],
    ['magazine', 'base.magazine', 5, 'magazine', 0.4, 50 * 1.4],
    ['maxAmmo', 'base.ammoMax', 60, 'ammoMax', 0.3, 600 * 1.3],
  ] as const)('%s takes %s before %s', (...[stat, bucket, value, mods, bonus, expected]) => {
    const { stats } = measure({ effects: [added(bucket, value), add(mods, bonus)] });
    const want = expected || quantizeCritMultiplier(TWO + 0.4) * 2.2;
    expect(stats[stat]?.value).toBeCloseTo(want, 9);
    expect(stats[stat]?.totals[0]?.bucket).toBe(bucket);
  });

  it('show only where something adds to the base', () => {
    const { critChance, multishot } = measure({ effects: [add('crit.chance', 1.5)] }).stats;
    expect(critChance.totals.map((total) => total.bucket)).not.toContain('base.critChance');
    expect(multishot.totals.map((total) => total.bucket)).toEqual(['multishot']);
  });

  it('lower the base too: Racking Wrath’s -10% crit on 20% leaves 10%, which Point Strike makes 25%', () => {
    const effects = [added('base.critChance', -0.1), add('crit.chance', 1.5)];
    expect(measure({ effects }).stats.critChance.value).toBeCloseTo(0.25, 12);
  });

  it('Hoplite Virtue’s +20 on 180 is 200 before Serration: 530, not 180 × 2.76', () => {
    const virtue = mod('hoplite-virtue', [added('base.damage', 20)]);
    const damage = { impact: 18, puncture: 144, slash: 18 };
    const hit = compose({ damage, modules: [virtue, SERRATION] });
    expect(hit.moddedBase).toMatchObject({ base: 180, value: 530 });
    expect(perType(hit, 'ratio')).toEqual({ impact: 0.1, puncture: 0.8, slash: 0.1 });
    expect(hit.moddedBase.totals.map((total) => total.bucket)).toEqual([
      'base.damage',
      'damage.base',
    ]);
  });
});
