import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { evaluate } from '#engine/api.ts';

import { loadRealLibrary } from './loadRealLibrary.ts';

const library = loadRealLibrary();

/** A level 60 Lancer's armor, as the Corrosive Projection test finds it. */
const ARMOR = 728;

type Setup = { readonly abilityStrength?: number; readonly withAura?: boolean };

/** The armor a Braton's first hit meets on a level 60 Lancer, under the named strips. */
const armorUnder = (
  strips: readonly string[],
  { abilityStrength, withAura = false }: Setup = {},
) => {
  const ids = withAura ? ['corrosive-projection', ...strips] : strips;
  const met = scenarioSchema.parse({
    ...scenario,
    build: {
      ...scenario.build,
      weaponId: 'braton',
      modules: ids.map((moduleId) => ({ moduleId })),
      ...(abilityStrength === undefined ? {} : { abilityStrength }),
    },
    enemy: { id: 'lancer', level: 60, steelPath: false, modifiers: [] },
  });
  return must(evaluate(met, library).trace[0]?.armor, 'Armor');
};

/** What is left of the armor after shares of it, kept whole and rounded down (T-48). */
const left = (share: number) => Math.max(Math.floor(ARMOR * (1 - share)), 0);

describe('armor strips from abilities (ABA-350)', () => {
  it('starts from 728 armor without them', () => {
    expect(armorUnder([])).toBe(ARMOR);
  });

  it.each([
    ['seeking-shuriken', 0.7],
    ['sonic-boom', 0.7],
    ['fusion-strike', 0.5],
    ['plein-air', 0.5],
    ['avalanche', 0.6],
    ['pulverize', 0.5],
    ['regurgitate', 0.75],
    ['pillage', 0.25],
    ['fracturing-crush', 0.75],
    ['terrify', 0.6],
    ['psychic-bolts', 0.8],
    ['reckoning', 0.6],
    ['tharros-strike', 0.5],
    ['abating-link', 0.6],
    ['the-lost-gaze', 0.5],
  ])('%s takes its page’s %s of the armor at 100% strength', (id, share) => {
    expect(armorUnder([id])).toBe(left(share));
  });

  it.each([
    'rakhalis-cavalry',
    'fire-blast',
    'thermal-sunder',
    'ophanim-eyes',
    'smite',
    'temporal-erosion',
    'bastille',
    'caustic-strike',
  ])('%s takes all of it, at its most, whatever the strength', (id) => {
    expect(armorUnder([id])).toBe(0);
    expect(armorUnder([id], { abilityStrength: 0.5 })).toBe(0);
  });

  it.each([
    ['seeking-shuriken', 1.43],
    ['sonic-boom', 1.43],
    ['avalanche', 1.67],
    ['terrify', 1.67],
    ['reckoning', 1.67],
    ['abating-link', 1.67],
    ['fusion-strike', 2],
    ['plein-air', 2],
    ['pulverize', 2],
    ['tharros-strike', 2],
    ['the-lost-gaze', 2],
    ['regurgitate', 1.34],
    ['fracturing-crush', 1.34],
    ['psychic-bolts', 1.25],
  ])('%s takes all of it at its page’s %s strength, and not just below', (id, strength) => {
    expect(armorUnder([id], { abilityStrength: strength })).toBe(0);
    expect(armorUnder([id], { abilityStrength: strength - 0.05 })).toBeGreaterThan(0);
  });

  it('adds to Corrosive Projection: the Armor page’s Terrify, 100% − 18% − 60%', () => {
    expect(armorUnder(['terrify'], { withAura: true })).toBe(left(0.18 + 0.6));
    expect(armorUnder(['terrify'], { withAura: true })).toBe(160);
  });

  it.each([
    ['fusion-strike', 1.64],
    ['plein-air', 1.64],
    ['the-lost-gaze', 1.64],
    ['avalanche', 1.37],
    ['terrify', 1.37],
  ])('%s takes all of it beside Corrosive Projection at its page’s %s strength', (id, strength) => {
    expect(armorUnder([id], { abilityStrength: strength, withAura: true })).toBe(0);
  });

  it('Polarize takes 400 points times strength, after the shares', () => {
    expect(armorUnder(['polarize'])).toBe(ARMOR - 400);
    expect(armorUnder(['polarize'], { abilityStrength: 1.5 })).toBe(ARMOR - 600);
    expect(armorUnder(['polarize'], { withAura: true })).toBe(Math.floor(ARMOR * 0.82 - 400));
    expect(armorUnder(['polarize'], { abilityStrength: 2 })).toBe(0);
  });
});
