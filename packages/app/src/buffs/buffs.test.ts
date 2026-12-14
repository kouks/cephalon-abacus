import { describe, expect, it } from 'vitest';

import { moduleOf } from '@/testing/library';

import { givesOf, isWarframeArcane, scalesWithStrength } from './buffs';

describe('isWarframeArcane', () => {
  it('tells a Warframe arcane from a weapon arcane', () => {
    expect(isWarframeArcane(moduleOf('arcane-fury'))).toBe(true);
    expect(isWarframeArcane(moduleOf('melee-crescendo'))).toBe(false);
  });
});

describe('scalesWithStrength', () => {
  it('finds strength in an effect or an extra hit', () => {
    expect(scalesWithStrength(moduleOf('roar'))).toBe(true);
    expect(scalesWithStrength(moduleOf('toxic-lash'))).toBe(true);
    expect(scalesWithStrength(moduleOf('damage-blessing'))).toBe(false);
  });
});

describe('givesOf', () => {
  it('says the first effect at its caster’s strength', () => {
    expect(givesOf(moduleOf('roar'), 2.45)).toBe('+122.5% faction damage');
    expect(givesOf(moduleOf('sonar'), 2.45)).toBe('12.25x damage');
    expect(givesOf(moduleOf('eclipse'), 1)).toBe('3x damage');
    expect(givesOf(moduleOf('arcane-avenger'), 2)).toBe('+45% crit chance');
  });

  it("names an element added to the weapon, and Electric Shield's a shield", () => {
    expect(givesOf(moduleOf('electric-shield'), 1)).toBe('+50% Electricity a shield');
    expect(givesOf(moduleOf('electric-shield-crit'), 1)).toBe('2x crit damage');
  });

  it('says an extra hit by its type', () => {
    expect(givesOf(moduleOf('toxic-lash'), 1)).toBe('+30% as Toxin');
    expect(givesOf(moduleOf('resupply'), 2)).toBe('+50% as an element');
    expect(givesOf(moduleOf('resupply'), 2, 'viral')).toBe('+50% as Viral');
  });
});

describe('givesOf, on the enemy', () => {
  it('says what a debuff does to the damage it takes, and to its armor', () => {
    expect(givesOf(moduleOf('beguiling-lantern'), 1)).toBe('2x damage taken');
    expect(givesOf(moduleOf('containment-wall'), 1)).toBe('+25% damage taken');
    expect(givesOf(moduleOf('hakchum'), 1)).toBe('2.5x Cold taken');
    expect(givesOf(moduleOf('magus-destruct'), 1)).toBe('+65% Puncture taken');
    expect(givesOf(moduleOf('seeking-shuriken'), 1)).toBe('-70% armor');
    expect(givesOf(moduleOf('polarize'), 1)).toBe('-400 armor');
    expect(givesOf(moduleOf('vicious-bond'), 1)).toBe('-15% armor a hit');
  });
});
