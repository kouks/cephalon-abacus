import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';
import { enemy } from '@abacus/data/testing/fixtures';

import { add, mod } from '@/testing/build';
import { attackOf, BLAST, GRENADE, measureBuild, simulateBuild } from '@/testing/metrics';
import type { HitTrace } from '@/trace/hitTrace';

/** An extra hit of a share of each hit, as one damage type, that procs as its rule says. */
const spawnOf = (pct: number, damageType: string, procRule = 'always') => ({
  id: 'extra',
  pct,
  damageType,
  procRule,
  critRule: 'never',
  factionRule: 'again',
});

/** Toxic Lash at its most: 30% of each hit as Toxin, sure to proc it. */
const LASH = mod('lash', [], { spawns: [spawnOf(0.3, 'toxin')] });
const INFECTED = mod('infected', [add('damage.element.toxin', 0.9)]);

/** 100 Impact a hit, no crits, no procs of its own. */
const PLAIN = attackOf('normal', { damage: { impact: 100 }, critChance: 0, statusChance: 0 });

const totalOf = ({ perType }: HitTrace) =>
  [...perType.values()].reduce((sum, value) => sum + value, 0);

const rowsOf = (setup: Parameters<typeof measureBuild>[0]) => {
  const [hit, extra] = measureBuild(setup).trace;
  return { hit: must(hit, 'The hit'), extra: must(extra, 'Its extra hit') };
};

const TARGET = { ...enemy, id: 'target', baseHealth: 1000 };
const ON_TARGET = { enemy: { id: 'target', level: 1, steelPath: false, modifiers: [] } };

describe('an extra hit (the wiki’s Extra Hit page, BIBLE §13)', () => {
  it('is the weapon hit times its share: 100 with 90% Toxin, 190.625 quantized, makes 57.19', () => {
    const { hit, extra } = rowsOf({ attacks: [PLAIN], modules: [INFECTED, LASH] });
    expect(totalOf(hit)).toBeCloseTo(190.625, 9);
    expect([...extra.perType.keys()]).toEqual(['toxin']);
    expect(extra.perType.get('toxin')).toBeCloseTo(57.1875, 9);
    expect(extra.extraOf).toEqual({ id: 'lash', name: 'lash' });
  });

  it('seeds its Toxin with itself, and ticks with the weapon’s Toxin bonus: (57.19 + 1) × 0.5 × 1.9', () => {
    const { hit, extra } = rowsOf({ attacks: [PLAIN], modules: [INFECTED, LASH] });
    expect(hit.dots).toEqual([]);
    const [poison] = extra.dots;
    expect(poison).toMatchObject({ status: 'poison', count: 1 });
    expect(poison?.seed).toBeCloseTo(57.1875, 9);
    expect(poison?.damage).toBeCloseTo((57.1875 + 1) * 0.5 * 1.9, 4);
  });

  it('counts faction twice, and its DoT three times', () => {
    const bane = mod('bane', [add('damage.faction.grineer', 0.3)]);
    const setup = {
      attacks: [PLAIN],
      modules: [bane, LASH],
      enemies: [TARGET],
      scenario: ON_TARGET,
    };
    const { hit, extra } = rowsOf(setup);
    expect(totalOf(hit)).toBeCloseTo(100 * 1.3 * 1.5, 9);
    expect(totalOf(extra)).toBeCloseTo(100 * 1.3 * 0.3 * 1.3, 9);
    expect(extra.dots[0]?.damage).toBeCloseTo((50.7 + 1) * 0.5 * 1.3, 4);
  });

  it('says what its base is: the hit’s factors on the weapon’s side, and its share (ABA-418)', () => {
    const bane = mod('bane', [add('damage.faction.grineer', 0.3)]);
    const modules = [bane, INFECTED, LASH];
    const { extra } = rowsOf({ attacks: [PLAIN], modules, enemies: [TARGET], scenario: ON_TARGET });
    const { kept, share } = must(extra.extraBase, 'What its base is');
    const untyped = kept.filter(({ type, value }) => type === undefined && value !== 1);
    const types = kept.filter(({ type }) => type !== undefined);
    expect(untyped.map(({ name, value }) => [name, value])).toEqual([
      ['base', 100],
      ['faction', 1.3],
    ]);
    expect(types.map(({ name }) => name)).toEqual(['share', 'share']);
    expect(types.reduce((sum, { value }) => sum + value, 0)).toBeCloseTo(1.90625, 12);
    expect(share).toBe(0.3);
    const base = extra.factors.find(({ name }) => name === 'base');
    expect(base?.value).toBeCloseTo(100 * 1.90625 * 1.3 * 0.3, 9);
  });

  it('says a flat one’s base is its own damage', () => {
    const flat = mod('flat', [], { spawns: [{ ...spawnOf(1, 'heat'), flat: 750 }] });
    const { extra } = rowsOf({ attacks: [PLAIN], modules: [flat] });
    expect(extra.extraBase).toEqual({ kept: [], flat: 750, share: 1 });
  });

  it('is of the hit’s crit tier, so it is its share of the hit, crits and all', () => {
    const critting = { ...PLAIN, critChance: 0.5, critMultiplier: 2, flags: ['canCrit'] };
    const { hit, extra } = rowsOf({ attacks: [critting], modules: [LASH] });
    expect(totalOf(extra) / totalOf(hit)).toBeCloseTo(0.3, 12);
  });

  it('doesn’t combine with the weapon’s elements', () => {
    const heat = mod('heat', [add('damage.element.heat', 0.9)]);
    const { hit, extra } = rowsOf({ attacks: [PLAIN], modules: [heat, LASH] });
    expect([...hit.perType.keys()]).toEqual(['impact', 'heat']);
    expect([...extra.perType.keys()]).toEqual(['toxin']);
  });

  it('procs at the weapon’s status chance when its rule says so, and only its own type', () => {
    const whisper = mod('whisper', [], { spawns: [spawnOf(0.26, 'toxin', 'statusChance')] });
    const rolling = { ...PLAIN, statusChance: 0.4 };
    const { extra } = rowsOf({ attacks: [rolling], modules: [whisper] });
    expect(extra.procs.map(({ status }) => status)).toEqual(['poison']);
    expect(extra.procs[0]?.count).toBeCloseTo(0.4, 12);
  });

  it('comes once for each pellet', () => {
    const three = { ...PLAIN, multishot: 3 };
    const { perShot } = measureBuild({ attacks: [three], modules: [LASH] });
    expect(perShot).toBeCloseTo(3 * 100 * 1.3, 9);
  });

  it('takes its share at the module’s rank', () => {
    const ranked = mod('ranked', [], {
      rank: { max: 3, perRank: [17 / 26, 23 / 26, 23 / 26, 1] },
      spawns: [spawnOf(0.26, 'toxin')],
    });
    const setup = {
      attacks: [PLAIN],
      modules: [ranked],
      build: { modules: [{ moduleId: 'ranked', rank: 0 }] },
    };
    expect(totalOf(rowsOf(setup).extra)).toBeCloseTo(17, 9);
  });
});

describe('an extra hit in a fight (BIBLE §9, §13)', () => {
  it('follows each hit, at the same time and pellet, and ticks apart from it', () => {
    const { trace, ticks } = simulateBuild({
      attacks: [PLAIN],
      modules: [LASH],
      scenario: { duration: 2 },
    });
    const [hit, extra] = trace;
    expect(hit?.extraOf).toBeUndefined();
    expect(extra).toMatchObject({ t: hit?.t, pellet: hit?.pellet, extraOf: { id: 'lash' } });
    const { kept = [], share } = extra?.extraBase ?? {};
    expect(share).toBe(0.3);
    expect(kept.find(({ name }) => name === 'base')?.value).toBe(100);
    expect(ticks.some(({ status }) => status === 'poison')).toBe(true);
  });

  it('doesn’t come of a hit that kills', () => {
    const fragile = { ...TARGET, baseHealth: 50 };
    const setup = { attacks: [PLAIN], modules: [LASH], enemies: [fragile] };
    const { trace, timeToKill } = simulateBuild({
      ...setup,
      scenario: { ...ON_TARGET, duration: 5 },
    });
    expect(timeToKill).toBe(0);
    expect(trace.map(({ extraOf }) => extraOf)).toEqual([undefined]);
  });
});

/** Thunderbolt at its most: 30% of hits explode for a flat 250 Blast, of the weapon's own hits. */
const BOLT = { ...spawnOf(1, 'blast', 'never'), flat: 250, chance: 0.3, factionRule: 'once' };

describe('an extra hit with a chance (Thunderbolt’s page, ABA-527)', () => {
  it('comes of a share of the hits in expected value: 100 and 30% of 250', () => {
    const thunder = mod('thunder', [], { spawns: [BOLT] });
    expect(measureBuild({ attacks: [PLAIN], modules: [thunder] }).perShot).toBeCloseTo(175, 9);
  });

  it('takes its chance at the module’s rank, its damage whole', () => {
    const ranked = mod('ranked', [], { rank: { max: 3, perRank: 'linear' }, spawns: [BOLT] });
    const setup = {
      attacks: [PLAIN],
      modules: [ranked],
      build: { modules: [{ moduleId: 'ranked', rank: 0 }] },
    };
    expect(measureBuild(setup).perShot).toBeCloseTo(100 + 0.075 * 250, 9);
  });

  it('comes of the attacks its filter lets in alone: a grenade’s, not the blast it sets off', () => {
    const anywhere = mod('anywhere', [], { spawns: [BOLT] });
    const direct = mod('direct', [], { spawns: [{ ...BOLT, filter: { exceptTags: ['linked'] } }] });
    const shot = (thunder: typeof anywhere) =>
      measureBuild({ attacks: [GRENADE, BLAST], modules: [thunder] }).perShot;
    expect(shot(anywhere) - shot(direct)).toBeCloseTo(75, 9);
  });

  it('is white whatever the hit’s crit, as a flat one takes none of the weapon’s bonuses', () => {
    const thunder = mod('thunder', [], { spawns: [BOLT] });
    const critting = { ...PLAIN, critChance: 0.5, critMultiplier: 2, flags: ['canCrit'] };
    const shot = (modules: readonly (typeof thunder)[]) =>
      measureBuild({ attacks: [critting], modules }).perShot;
    expect(shot([thunder]) - shot([])).toBeCloseTo(75, 9);
  });

  it('comes of about as many hits in a Monte Carlo fight, each whole and white', () => {
    const thunder = mod('thunder', [], { spawns: [BOLT] });
    const critting = { ...PLAIN, critChance: 0.5, critMultiplier: 2, flags: ['canCrit'] };
    const { trace } = simulateBuild({
      attacks: [critting],
      modules: [thunder],
      scenario: { duration: 60, mode: 'montecarlo', seed: 1, run: 0 },
    });
    const hits = trace.filter(({ extraOf }) => extraOf === undefined).length;
    const bolts = trace.filter(({ extraOf }) => extraOf?.id === 'thunder');
    expect(hits).toBeGreaterThanOrEqual(100);
    expect(bolts.length / hits).toBeGreaterThan(0.2);
    expect(bolts.length / hits).toBeLessThan(0.4);
    expect(bolts.every((bolt) => Math.abs(totalOf(bolt) - 250) < 1e-9)).toBe(true);
  });
});
