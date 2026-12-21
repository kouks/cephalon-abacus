import { describe, expect, it } from 'vitest';

import { moduleOf, weaponOf } from '@/testing/library';

import { givesOf, isWarframeArcane, scalesWithStrength, weaponTagsOf } from './buffs';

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
    expect(givesOf(moduleOf('coaction-drift'), 1)).toBe('+15% aura strength');
  });

  it("names an element added to the weapon, and Electric Shield's a shield", () => {
    expect(givesOf(moduleOf('electric-shield'), 1)).toBe('+50% Electricity a shield');
    expect(givesOf(moduleOf('electric-shield-crit'), 1)).toBe('2x crit damage');
  });

  it('says an extra hit by its type', () => {
    expect(givesOf(moduleOf('toxic-lash'), 1)).toBe('+30% as Toxin');
    expect(givesOf(moduleOf('resupply'), 2)).toBe('+50% as an element');
    expect(givesOf(moduleOf('resupply'), 2, { element: 'viral' })).toBe('+50% as Viral');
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

describe('givesOf, on neither damage nor crits (ABA-541)', () => {
  it.each([
    ['amalgam-ripkas-true-steel-buff', '+20% reload speed'],
    ['amalgam-argonak-metal-auger-buff', '+6 base armor stripped a hit'],
    ['mark-of-the-beast-buff', '+120% status chance'],
    ['void-fuel', '+40% ammo efficiency'],
    ['rising-storm', '+10 seconds of combo'],
    ['vexoric-tauron-strike', '+8 initial combo'],
    ['tandem-bond', '+6 combo for each companion hit'],
    ['charm', '200% crit chance at least'],
    ['ambush', '+240% damage'],
  ])('says what %s gives: %s', (id, gives) => {
    expect(givesOf(moduleOf(id), 1)).toBe(gives);
  });
});

describe('givesOf, on a weapon', () => {
  const on = (id: string) => ({ tags: weaponTagsOf(weaponOf(id)) });

  it('caps each value and adds those that reach the weapon: Blood Gambit on Corecracker', () => {
    const gambit = moduleOf('blood-gambit');
    expect(givesOf(gambit, 3.29, on('braton'))).toBe('+200% multishot');
    expect(givesOf(gambit, 3.29, on('corecracker'))).toBe('+400% multishot');
    expect(givesOf(gambit, 1, on('corecracker'))).toBe('+150% multishot');
  });

  it('scales Redline with its caster’s duration, not strength (T-121)', () => {
    const redline = moduleOf('redline');
    expect(givesOf(redline, 1.3, on('braton'))).toBe('+75% fire rate');
    expect(givesOf(redline, 1, { ...on('braton'), duration: 1.3 })).toBe('+97.5% fire rate');
    expect(givesOf(redline, 1, { ...on('gram-prime'), duration: 1.3 })).toBe('+52% fire rate');
  });

  it('says what reaches the weapon: Metronome’s melee damage on a sword', () => {
    expect(givesOf(moduleOf('metronome'), 1, on('braton'))).toBe('+30% multishot');
    expect(givesOf(moduleOf('metronome'), 1, on('gram-prime'))).toBe('+30% damage');
  });
});
