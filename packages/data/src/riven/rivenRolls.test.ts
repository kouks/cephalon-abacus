import { describe, expect, it } from 'vitest';

import type { RivenTrait } from '@/schema/rivenTrait';

import { rivenNameOf, rivenRange, rollOf } from './rivenRolls';

const trait = (id: RivenTrait['id'], extra: Partial<RivenTrait> = {}): RivenTrait => ({
  id,
  name: id,
  source: 'https://wiki.warframe.com/w/Riven_Mods',
  gameVersion: '44.1.4.1',
  coefficients: { rifle: 0.01 },
  ...extra,
});

const twoAndCurse = { kind: 'rifle', counts: { positives: 2, negatives: 1 } } as const;

describe('rivenRange', () => {
  it('is b × 10 × 9 × 1.2 × L × 0.9 to 1.1 at rank 8: 0.01 is 120.3 to 147% with 2+1', () => {
    expect(rivenRange(trait('multishot'), twoAndCurse)).toEqual({ least: 120.3, most: 147 });
  });

  it('a negative stat takes the malus, its least the furthest below nothing', () => {
    const curse = { ...twoAndCurse, curse: true };
    expect(rivenRange(trait('multishot'), curse)).toEqual({ least: -58.8, most: -48.1 });
  });

  it('a stat at rank 0 is a ninth of the same at rank 8', () => {
    expect(rivenRange(trait('multishot'), { ...twoAndCurse, rank: 0 })).toEqual({
      least: 13.4,
      most: 16.3,
    });
  });

  it('shows faction damage as a multiplier, and Ammo Efficiency as −100v%', () => {
    expect(rivenRange(trait('grineer'), twoAndCurse)).toEqual({ least: 2.2, most: 2.47 });
    const efficiency = trait('ammoEfficiency', { coefficients: { rifle: -0.005 } });
    expect(rivenRange(efficiency, twoAndCurse)).toEqual({ least: 60.1, most: 73.5 });
  });

  it('is undefined where the class can’t roll the stat, or no riven has the counts', () => {
    expect(rivenRange(trait('multishot'), { ...twoAndCurse, kind: 'melee' })).toBeUndefined();
    const counts = [
      { positives: 1, negatives: 0 },
      { positives: 4, negatives: 0 },
      { positives: 3, negatives: 2 },
    ];
    for (const count of counts) {
      expect(rivenRange(trait('multishot'), { ...twoAndCurse, counts: count })).toBeUndefined();
    }
    const curse = { kind: 'rifle', counts: { positives: 2, negatives: 0 }, curse: true } as const;
    expect(rivenRange(trait('multishot'), curse)).toBeUndefined();
  });
});

describe('rollOf', () => {
  it('is the roll a shown value is at, a negated stat’s and a curse’s alike', () => {
    expect(rollOf(trait('multishot'), twoAndCurse, 147)).toBeCloseTo(1.1, 3);
    const efficiency = trait('ammoEfficiency', { coefficients: { rifle: -0.005 } });
    expect(rollOf(efficiency, twoAndCurse, 60.1)).toBeCloseTo(0.9, 2);
    expect(rollOf(trait('multishot'), { ...twoAndCurse, curse: true }, -48.1)).toBeCloseTo(0.9, 3);
  });
});

describe('rivenNameOf', () => {
  const rolled = (prefix: string, suffix: string, roll: number) => ({
    trait: trait('damage', { prefix, suffix }),
    roll,
  });

  it('is undefined for fewer than 2 or more than 3 positives', () => {
    expect(rivenNameOf([rolled('Visi', 'Ata', 1)])).toBeUndefined();
    const four = ['Visi', 'Acri', 'Sati', 'Crita'].map((prefix) => rolled(prefix, 'Ata', 1));
    expect(rivenNameOf(four)).toBeUndefined();
  });

  it('is undefined where a stat gives no name, as Chance to Gain Combo Count', () => {
    const unnamed = { trait: trait('comboGainChance'), roll: 1.1 };
    expect(rivenNameOf([unnamed, rolled('Visi', 'Ata', 1)])).toBeUndefined();
  });
});
