import { describe, expect, it } from 'vitest';

import type { EnemyStats } from '@/enemy/scaleEnemy';

import { armorShare, defenceOf, firstLayer, hasLayer } from './defence';

describe('armor', () => {
  it.each([
    [0, 1],
    [300, 0.7],
    [2700, 0.1],
    [5000, 300 / 5300],
  ])('of %d leaves %d of the damage', (armor, share) => {
    expect(armorShare(armor)).toBeCloseTo(share, 12);
  });

  it('meets its square root at 2,700, and runs on above it', () => {
    expect(armorShare(2700)).toBeCloseTo(armorShare(2700.000001), 6);
    expect(armorShare(27_000)).toBeLessThan(armorShare(2700));
  });

  it('below none takes nothing off', () => {
    expect(armorShare(-50)).toBe(1);
  });
});

const stat = (value: number) => ({ value, terms: [] });

const statsOf = (overguard: number, shield: number, armor = 0): EnemyStats => ({
  level: 1,
  health: stat(100),
  shield: stat(shield),
  armor: stat(armor),
  overguard: stat(overguard),
});

describe('the first layer a hit meets', () => {
  it.each([
    ['overguard', statsOf(12, 50)],
    ['shield', statsOf(0, 50)],
    ['health', statsOf(0, 0)],
    ['health', undefined],
  ] as const)('is %s', (layer, stats) => {
    expect(firstLayer(stats)).toBe(layer);
  });
});

it('a layer is there if the enemy has some of it, and health always', () => {
  const stats = statsOf(0, 50);
  expect(['overguard', 'shield', 'health'].map((layer) => hasLayer(layer as never, stats))).toEqual(
    [false, true, true],
  );
  expect(hasLayer('shield', undefined)).toBe(false);
  expect(hasLayer('health', undefined)).toBe(true);
});

describe('a defence', () => {
  const rules = new Map();
  const stats = statsOf(12, 50, 300);

  it('meets the first layer the enemy has, with all of each', () => {
    expect(defenceOf({ stats, rules })).toEqual({
      layer: 'overguard',
      armor: 300,
      left: { overguard: 12, shield: 50, health: 100 },
      rules,
    });
  });

  it('meets the layer the scenario names, and those before it are gone', () => {
    const met = defenceOf({ layer: 'health', stats, rules });
    expect([met.layer, met.left]).toEqual(['health', { overguard: 0, shield: 0, health: 100 }]);
  });

  it('has none of each layer that broke, and the shield gate open if shields did (T-49)', () => {
    const shields = defenceOf({ broken: ['overguard', 'shield'], stats, rules });
    expect([shields.layer, shields.left, shields.gated]).toEqual([
      'health',
      { overguard: 0, shield: 0, health: 100 },
      true,
    ]);
    const overguard = defenceOf({ broken: ['overguard'], left: { shield: 40 }, stats, rules });
    expect([overguard.layer, overguard.left.shield]).toEqual(['shield', 40]);
    expect(overguard).not.toHaveProperty('gated');
  });

  it('meets the first layer the enemy has left, if the scenario says what that is', () => {
    const met = defenceOf({ left: { overguard: 0, shield: 20 }, stats, rules });
    expect([met.layer, met.left]).toEqual(['shield', { overguard: 0, shield: 20, health: 100 }]);
  });

  it('carries the armor over the cap, where the cap lowered it', () => {
    const capped = { ...statsOf(0, 0), armor: { value: 2700, terms: [], uncapped: 6441 } };
    const defence = defenceOf({ stats: capped, rules: new Map() });
    expect([defence.armor, defence.uncappedArmor]).toEqual([2700, 6441]);
    expect(defenceOf({ stats: statsOf(0, 0, 300), rules: new Map() })).not.toHaveProperty(
      'uncappedArmor',
    );
  });

  it('carries armor with its fraction, where the game keeps it whole (T-54)', () => {
    const lancer = { ...statsOf(0, 0), armor: { value: 553, terms: [], fraction: 553.75 } };
    const defence = defenceOf({ stats: lancer, rules: new Map() });
    expect([defence.armor, defence.armorWithFraction]).toEqual([553, 553.75]);
    expect(defenceOf({ stats: statsOf(0, 0, 300), rules: new Map() })).not.toHaveProperty(
      'armorWithFraction',
    );
  });

  it('carries how the game keeps armor whole, where it does', () => {
    const stats = statsOf(0, 0, 300);
    expect(defenceOf({ stats, rules: new Map(), armorRounding: 'down' }).armorRounding).toBe(
      'down',
    );
    expect(defenceOf({ stats, rules: new Map() })).not.toHaveProperty('armorRounding');
  });

  it('of the neutral dummy is endless health without armor', () => {
    expect(defenceOf({ stats: undefined, rules })).toEqual({
      layer: 'health',
      armor: 0,
      left: { overguard: 0, shield: 0, health: Number.POSITIVE_INFINITY },
      rules,
    });
  });
});
