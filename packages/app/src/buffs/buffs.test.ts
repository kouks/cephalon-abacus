import { describe, expect, it } from 'vitest';

import { library, moduleOf } from '@/testing/library';

import { buffOptions, givesOf, isWarframeArcane, scalesWithStrength } from './buffs';

const modules = [...library.modules.values()];

describe('buffOptions', () => {
  it('lists abilities, Warframe arcanes and debuffs, in sections', () => {
    const options = buffOptions(modules, []);
    const sectionOf = (id: string) => options.find((option) => option.id === id)?.section;
    expect(sectionOf('roar')).toBe('Abilities and blessings');
    expect(sectionOf('damage-blessing')).toBe('Abilities and blessings');
    expect(sectionOf('arcane-avenger')).toBe('Warframe arcanes');
    expect(sectionOf('sonar')).toBe('Debuffs');
  });

  it('leaves out weapon arcanes, mods, missions and what is added', () => {
    const ids = buffOptions(modules, ['roar']).map(({ id }) => id);
    expect(ids).not.toContain('primary-merciless');
    expect(ids).not.toContain('serration');
    expect(ids).not.toContain('bold-venture');
    expect(ids).not.toContain('roar');
  });
});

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

  it('says an extra hit by its type', () => {
    expect(givesOf(moduleOf('toxic-lash'), 1)).toBe('+30% as Toxin');
    expect(givesOf(moduleOf('resupply'), 2)).toBe('+50% as an element');
  });
});
