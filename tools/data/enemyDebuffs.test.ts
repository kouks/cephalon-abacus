import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { buildMetrics } from '#engine/metrics/buildMetrics.ts';

import { realLibrary as library } from './realAttack.ts';

type Setup = {
  readonly weaponId?: string;
  readonly modules?: readonly object[];
  readonly modifiers?: readonly object[];
  readonly abilityStrength?: number;
  readonly enemyId?: string;
};

/** A rank 30 weapon, a Braton unless named, at the body of a level 1 Lancer, or an Eximus one. */
const metricsOf = ({
  weaponId = 'braton',
  modules = [],
  modifiers = [],
  abilityStrength,
  enemyId = 'lancer',
}: Setup) =>
  buildMetrics(
    scenarioSchema.parse({
      ...scenario,
      build: {
        ...scenario.build,
        weaponId,
        modules,
        ...(abilityStrength === undefined ? {} : { abilityStrength }),
      },
      enemy: { ...scenario.enemy, id: enemyId, level: 1, modifiers },
      aim: { head: 0, body: 1 },
    }),
    library,
  );

const hitOf = (setup: Setup) =>
  must(metricsOf(setup).byAttack[0]?.shots[0]?.shot.hits[0], 'A hit').hit;

const ratio = (setup: Setup) =>
  metricsOf(setup).perShot / metricsOf({ ...setup, modules: [], modifiers: [] }).perShot;
const factorOf = (setup: Setup, name: string) =>
  hitOf(setup).trace.factors.find((factor) => factor.name === name)?.value;
const bleedOf = (setup: Setup) =>
  must(
    hitOf(setup).trace.dots.find(({ status, tier }) => status === 'bleed' && !tier),
    'A white Bleed',
  );

const id = (moduleId: string, more: object = {}) => [{ moduleId, ...more }];

/** On an Eximus, the only enemy that carries it. */
const ENTROPIC = { enemyId: 'lancer-eximus', modifiers: id('entropic-eximus') };

describe('Sonar (BIBLE §13, ABA-125)', () => {
  it('multiplies a hit by 5 × strength, a final factor of its own', () => {
    expect(factorOf({ modules: id('sonar') }, 'final.sonar')).toBe(5);
    expect(ratio({ modules: id('sonar') })).toBeCloseTo(5, 9);
    expect(factorOf({ modules: id('sonar'), abilityStrength: 1.5 }, 'final.sonar')).toBe(7.5);
  });

  it('is 2x at rank 0', () => {
    expect(factorOf({ modules: id('sonar', { rank: 0 }) }, 'final.sonar')).toBeCloseTo(2, 12);
  });

  it("is in the seed of a hit's DoTs, as the wiki's Sonar page says", () => {
    const seed = bleedOf({ modules: id('sonar') }).seed / bleedOf({}).seed;
    expect(seed).toBeCloseTo(5, 9);
  });
});

describe('What the enemy takes, from Eximus units and missions (BIBLE §10, ABA-125)', () => {
  it('an Entropic Eximus takes 90% less from primary and secondary weapons', () => {
    expect(factorOf(ENTROPIC, 'reduction')).toBeCloseTo(0.1, 12);
    expect(ratio({ ...ENTROPIC, weaponId: 'lex' })).toBeCloseTo(0.1, 9);
  });

  it('and no less on an enemy that isn’t an Eximus (ABA-595)', () => {
    expect(ratio({ ...ENTROPIC, enemyId: 'lancer' })).toBe(1);
  });

  it('and all of it from melee', () => {
    const melee = { ...ENTROPIC, weaponId: 'gram-prime' };
    expect(factorOf(melee, 'reduction')).toBe(1);
    expect(ratio(melee)).toBeCloseTo(1, 12);
  });

  it("an Entropic Eximus's reduction reaches the DoTs of the weapons it reduces", () => {
    const tick = bleedOf(ENTROPIC);
    expect(tick.factors.find(({ name }) => name === 'reduction')?.value).toBeCloseTo(0.1, 12);
  });

  it("a Guardian Eximus's ward: 90% less from every attack", () => {
    const melee = { weaponId: 'gram-prime', modifiers: id('guardian-eximus-ward') };
    expect(ratio(melee)).toBeCloseTo(0.1, 9);
  });

  it('Bold Venture: +15%, and multiplies with a ward', () => {
    expect(ratio({ modifiers: id('bold-venture') })).toBeCloseTo(1.15, 9);
    const both = [...id('bold-venture'), ...id('guardian-eximus-ward')];
    expect(ratio({ modifiers: both })).toBeCloseTo(0.115, 9);
  });
});

describe('effective health with mission modifiers (BIBLE §10, ABA-256)', () => {
  const ehp = (modifiers: readonly object[] = []) =>
    must(metricsOf({ modifiers }).effectiveHealth, 'A Lancer has its effective health');

  it('is health through armor at its level: a level 1 Lancer’s 100 through 200 armor', () => {
    expect(ehp()).toBeCloseTo(100 / (1 - 0.9 * Math.sqrt(200 / 2700)), 9);
  });

  it('is ten times as much behind a ward, and 1.15 times less with Bold Venture', () => {
    expect(ehp(id('guardian-eximus-ward')) / ehp()).toBeCloseTo(10, 9);
    expect(ehp() / ehp(id('bold-venture'))).toBeCloseTo(1.15, 9);
  });
});
