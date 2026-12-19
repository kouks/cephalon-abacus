import { describe, expect, it } from 'vitest';

import type { StatStep } from '@/build/steps';
import { add } from '@/testing/build';
import { measure } from '@/testing/stats';

import type { ModdedStat } from './moddedStat';

/** Each step as how, from and to, rounded to ten digits. */
const read = ({ steps }: ModdedStat) =>
  steps.map(({ how, from, value }: StatStep) => [
    how,
    Number(from.toPrecision(10)),
    Number(value.toPrecision(10)),
  ]);

const valuesOf = ({ steps }: ModdedStat) =>
  steps.map(({ parts }) => parts.map(({ value }) => Number(value.toPrecision(10))));

/** The test rifle: 8 shots/s, 45 rounds, 2 s reload, 20% crit at 2x, 10% status. */
describe("each stat's steps end at its value (ABA-582)", () => {
  it('multishot: times one plus its bonuses', () => {
    const { multishot } = measure({ effects: [add('multishot', 0.9)] }).stats;
    expect(read(multishot)).toEqual([['stack', 1, 1.9]]);
    expect(multishot.steps[0]?.parts[0]?.contribution?.source.id).toBe('build');
  });

  it('multishot: of 7 beams, all but one times its bonuses, and says so (T-138)', () => {
    const beam = {
      rampStartPct: 0.7,
      rampTime: 0.6,
      decayDelay: 0.8,
      decayTime: 2,
      unmultiplied: 1,
    };
    const { multishot } = measure({
      effects: [add('multishot', 1.2)],
      attack: { multishot: 7, beam },
    }).stats;
    expect(read(multishot)).toEqual([['stack', 7, 14.2]]);
    expect(multishot.value).toBeCloseTo(14.2);
    expect(multishot.steps[0]?.parts[0]).toMatchObject({ scaled: { by: 6 / 7, why: 'beams' } });
  });

  it('crit chance: relative, then flat', () => {
    const { critChance } = measure({
      effects: [add('crit.chance', 2), add('crit.chanceFlat', 0.45, { op: 'ADD' })],
    }).stats;
    expect(read(critChance)).toEqual([
      ['stack', 0.2, 0.6],
      ['add', 0.6, 1.05],
    ]);
  });

  it('crit chance: a set chance in place of every other bonus', () => {
    const { critChance } = measure({
      effects: [add('crit.chance', 2), add('crit.chance', 0.5, { op: 'OVERRIDE' })],
    }).stats;
    expect(read(critChance)).toEqual([['set', 0.2, 0.5]]);
    expect(valuesOf(critChance)).toEqual([[0.5]]);
  });

  it('crit multiplier: from its quantized base, base bonuses, relative, flat and final', () => {
    const { critMultiplier } = measure({
      effects: [
        add('base.critMultiplier', 0.5, { op: 'ADD' }),
        add('crit.damage', 1),
        add('crit.damageFlat', 0.5, { op: 'ADD' }),
        add('crit.damageFinal', 0.1, { op: 'MULTIPLY' }),
      ],
    }).stats;
    const steps = critMultiplier.steps.map(({ how, from, value }) => [
      how,
      Number(from.toFixed(3)),
      Number(value.toFixed(3)),
    ]);
    expect(steps).toEqual([
      ['add', 2, 2.501],
      ['stack', 2.501, 5.001],
      ['add', 5.001, 5.501],
      ['each', 5.501, 6.051],
    ]);
    expect(critMultiplier.steps[0]?.from).toBe(critMultiplier.base);
    expect(critMultiplier.steps.at(-1)?.value).toBe(critMultiplier.value);
  });

  it('status chance: relative, then flat', () => {
    const { statusChance } = measure({
      effects: [add('status.chance', 1), add('status.chanceFlat', 0.1, { op: 'ADD' })],
    }).stats;
    expect(read(statusChance)).toEqual([
      ['stack', 0.1, 0.2],
      ['add', 0.2, 0.3],
    ]);
  });

  it('fire rate: a bow counts its bonuses twice, and says so', () => {
    const { fireRate } = measure({
      effects: [add('fireRate', 0.6)],
      weaponChange: { fireRateBonusScale: 2 },
    }).stats;
    expect(read(fireRate)).toEqual([['stack', 8, 17.6]]);
    expect(fireRate.steps[0]?.parts[0]).toMatchObject({
      value: 1.2,
      scaled: { by: 2, why: 'bow' },
    });
  });

  it('fire rate: none below zero', () => {
    const { fireRate } = measure({ effects: [add('fireRate', -1.5)] }).stats;
    expect(read(fireRate)).toEqual([
      ['stack', 8, -4],
      ['atLeast', -4, 0],
    ]);
  });

  it('magazine: to whole rounds, as the game rounds 45 × 1.3 to 58', () => {
    const { magazine } = measure({ effects: [add('magazine', 0.3)] }).stats;
    expect(read(magazine ?? { base: 0, value: 0, totals: [], steps: [] })).toEqual([
      ['stack', 45, 58.5],
      ['round', 58.5, 58],
    ]);
  });

  it('reload: divided by one plus its bonuses', () => {
    const { reloadTime } = measure({ effects: [add('reload', 0.3)] }).stats;
    expect(reloadTime?.steps).toMatchObject([{ how: 'divide', from: 2, by: 1.3 }]);
    expect(reloadTime?.steps[0]?.value).toBe(reloadTime?.value);
  });

  it('reload while holstered: one over the share refilled a second', () => {
    const { reloadTime } = measure({
      effects: [add('holsterReload', 0.2, { op: 'ADD' })],
      holster: true,
    }).stats;
    expect(reloadTime?.steps).toMatchObject([{ how: 'invert', from: 0.2, value: 5 }]);
    expect(reloadTime?.steps[0]?.parts.map(({ value }) => value)).toEqual([0.2]);
  });

  it('ammo efficiency: at most 75%, then what spends nothing makes the rest free', () => {
    const { ammoEfficiency } = measure({
      effects: [add('ammoEfficiency', 0.9, { op: 'ADD' }), add('ammoCost', -1, { op: 'MULTIPLY' })],
    }).stats;
    expect(read(ammoEfficiency)).toEqual([
      ['add', 0, 0.9],
      ['atMost', 0.9, 0.75],
      ['cost', 0.75, 1],
    ]);
    expect(ammoEfficiency.steps.at(-1)?.by).toBe(0);
  });

  it('none where nothing changes a stat', () => {
    expect(measure().stats.multishot.steps).toEqual([]);
  });
});
