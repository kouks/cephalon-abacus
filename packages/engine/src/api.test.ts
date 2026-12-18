import { describe, expect, it } from 'vitest';

import type { Scenario } from '@abacus/data/schema/scenario';
import { enemy } from '@abacus/data/testing/fixtures';

import {
  add,
  GALVANIZED_CHAMBER,
  makeLibrary,
  makeScenario,
  mod,
  SERRATION,
} from '@/testing/build';
import { attackOf, fightOf } from '@/testing/metrics';

import { API_VERSION, evaluate, fightDps, simulate } from './api';

const modules = [SERRATION, GALVANIZED_CHAMBER];
const library = makeLibrary(modules);

const scenarioOf = (change: Partial<Scenario> = {}): Scenario => ({
  ...makeScenario(modules.map(({ id }) => ({ moduleId: id }))),
  aim: { head: 0.5, body: 0.5 },
  enemy: { id: 'neutral-dummy', level: 1, steelPath: false, modifiers: [] },
  ...change,
});

const freeze = <Value>(value: Value): Value => {
  if (typeof value === 'object' && value !== null) Object.values(value).forEach(freeze);
  return Object.freeze(value);
};

/** What in a value is not plain data. */
const notPlain = (value: unknown, path = 'result'): readonly string[] => {
  if (value instanceof Map) {
    return [...value].flatMap(([key, entry]) => notPlain(entry, `${path}.${String(key)}`));
  }
  if (typeof value === 'object' && value !== null) {
    return Object.entries(value).flatMap(([key, entry]) => notPlain(entry, `${path}.${key}`));
  }
  return ['number', 'string', 'boolean', 'undefined'].includes(typeof value) ? [] : [path];
};

describe('evaluate', () => {
  it('has the enemy’s stats, when it has some', () => {
    const charger = { id: 'charger', level: 200, steelPath: true, modifiers: [] };
    expect(() => evaluate(scenarioOf({ enemy: charger }), library)).toThrow('No enemy "charger"');
    expect(evaluate(scenarioOf(), library)).not.toHaveProperty('enemy');
    const withEnemy = makeLibrary(modules, {}, [enemy]);
    const met = { ...charger, id: 'test-enemy', level: 101 };
    const { enemy: stats } = evaluate(scenarioOf({ enemy: met }), withEnemy);
    expect(stats?.level).toBe(101);
    expect(stats?.health.value).toBeCloseTo(2.5 * 100 * 101, 1);
    expect(notPlain(stats)).toEqual([]);
  });

  it('names the layer the hits meet', () => {
    const shielded = makeLibrary(modules, {}, [{ ...enemy, baseShield: 50 }]);
    const met = { id: 'test-enemy', level: 1, steelPath: false, modifiers: [] };
    expect(evaluate(scenarioOf({ enemy: met }), shielded).layer).toBe('shield');
    const onHealth = { ...met, layer: 'health' } as const;
    expect(evaluate(scenarioOf({ enemy: onHealth }), shielded).layer).toBe('health');
    expect(evaluate(scenarioOf(), library).layer).toBe('health');
  });

  it('has these fields, in this version', () => {
    const result = evaluate(scenarioOf(), library);
    expect(result.apiVersion).toBe(5);
    expect(API_VERSION).toBe(5);
    expect(Object.keys(result).sort()).toEqual([
      'apiVersion',
      'assumed',
      'attackId',
      'burstDps',
      'burstFactors',
      'byAttack',
      'dot',
      'layer',
      'lifetimeDamage',
      'perShot',
      'sustainedDps',
      'trace',
      'warnings',
    ]);
    expect(Object.keys(result.byAttack[0] ?? {}).sort()).toEqual([
      'attackId',
      'breaks',
      'burstDps',
      'composition',
      'dot',
      'lifetimeDamage',
      'name',
      'perShot',
      'rates',
      'shots',
      'stats',
      'sustainedDps',
    ]);
    expect(Object.keys(result.trace[0] ?? {}).sort()).toEqual([
      'armor',
      'dots',
      'factors',
      'layer',
      'part',
      'pellet',
      'perType',
      'procs',
      'switches',
      't',
    ]);
  });

  it('gives plain data', () => {
    expect(notPlain(evaluate(scenarioOf(), library))).toEqual([]);
  });

  it('gives the same result for the same scenario', () => {
    expect(evaluate(scenarioOf(), library)).toEqual(evaluate(scenarioOf(), library));
  });

  it('leaves the scenario as it is', () => {
    expect(() => evaluate(freeze(scenarioOf()), library)).not.toThrow();
  });

  it('takes other assumptions', () => {
    const vitalSense = mod('vital-sense', [add('crit.damage', 1.2)]);
    const attacks = [attackOf('normal', { critChance: 1, flags: ['canCrit', 'canHeadshot'] })];
    const critical = makeLibrary([vitalSense], { attacks });
    const build = { ...scenarioOf().build, modules: [{ moduleId: 'vital-sense' }] };
    const onHead = scenarioOf({ build, aim: { head: 1, body: 0 } });

    const assumptions = { headcritScalesModded: false };
    const changed = evaluate(onHead, critical, { assumptions }).perShot;
    expect(changed / evaluate(onHead, critical).perShot).toBeCloseTo(3.2 / 4.4, 9);
  });

  it('names an assumption only where it changed what it read', () => {
    const speedTrigger = mod('speed-trigger', [add('fireRate', 0.6)]);
    const build = { ...scenarioOf().build, modules: [{ moduleId: 'speed-trigger' }] };
    const assumedOf = (weaponChange: object) =>
      evaluate(scenarioOf({ build }), makeLibrary([speedTrigger], weaponChange)).assumed;
    expect(assumedOf({ fireRateBonusScale: 2 })).toContain('bowFireRateDoubled');
    expect(assumedOf({})).not.toContain('bowFireRateDoubled');
  });

  it('throws if there is nothing to evaluate', () => {
    const build = { ...scenarioOf().build, weaponId: 'nothing' };
    expect(() => evaluate(scenarioOf({ build }), library)).toThrow('No weapon "nothing"');
    const enemy = { ...scenarioOf().enemy, id: 'nobody' };
    expect(() => evaluate(scenarioOf({ enemy }), library)).toThrow('No enemy "nobody"');
  });
});

describe('simulate', () => {
  const short = scenarioOf({ duration: 2 });

  it('has these fields, in this version', () => {
    const result = simulate(short, library);
    expect(result.apiVersion).toBe(API_VERSION);
    expect(Object.keys(result).sort()).toEqual([
      'apiVersion',
      'assumed',
      'attackId',
      'direct',
      'dot',
      'lasted',
      'layer',
      'series',
      'summary',
      'ticks',
      'timeline',
      'trace',
      'warnings',
    ]);
    expect(Object.keys(result.series).sort()).toEqual(['direct', 'dot', 'step']);
  });

  it('gives plain data, the same for the same scenario, and leaves it as it is', () => {
    const result = simulate(freeze(scenarioOf({ duration: 2 })), library);
    expect(notPlain(result)).toEqual([]);
    expect(result).toEqual(simulate(short, library));
  });

  it('fights with the firing mode the headline is for', () => {
    expect(simulate(short, library).attackId).toBe(evaluate(short, library).attackId);
  });

  it('takes other assumptions', () => {
    const vitalSense = mod('vital-sense', [add('crit.damage', 1.2)]);
    const noProcs = { critChance: 1, statusChance: 0, flags: ['canCrit', 'canHeadshot'] };
    const critical = makeLibrary([vitalSense], { attacks: [attackOf('normal', noProcs)] });
    const build = { ...short.build, modules: [{ moduleId: 'vital-sense' }] };
    const onHead = { ...short, build, aim: { head: 1, body: 0 } };
    const assumptions = { headcritScalesModded: false };
    const changed = simulate(onHead, critical, { assumptions }).direct;
    expect(changed / simulate(onHead, critical).direct).toBeCloseTo(3.2 / 4.4, 9);
  });

  it('throws if there is nothing to fight with or against', () => {
    const build = { ...short.build, weaponId: 'nothing' };
    expect(() => simulate({ ...short, build }, library)).toThrow('No weapon "nothing"');
    const enemy = { ...short.enemy, id: 'nobody' };
    expect(() => simulate({ ...short, enemy }, library)).toThrow('No enemy "nobody"');
  });
});

describe('fightDps (ABA-517)', () => {
  const slashing = attackOf('normal', { damage: { slash: 200 }, statusChance: 1 });
  const shielded = { ...enemy, id: 'shielded', baseShield: 400, baseHealth: 2000 };
  const onShielded = { enemy: { id: 'shielded', level: 1, steelPath: false, modifiers: [] } };
  const fights = [
    ['a dummy that lives through it', {}],
    ['procs, and their ticks', { attacks: [slashing] }],
    ['shields, and a kill', { attacks: [slashing], enemies: [shielded], scenario: onShielded }],
    ['a Monte Carlo scenario, in expected value', { scenario: { mode: 'montecarlo', runs: 4 } }],
  ] as const;

  const both = (setup: (typeof fights)[number][1]) => {
    const { scenario, library: built } = fightOf(setup);
    const { direct, dot, lasted, timeToKill } = simulate({ ...scenario, mode: 'expected' }, built);
    const totals = { direct, dot, lasted, ...(timeToKill === undefined ? {} : { timeToKill }) };
    return { totals, alone: fightDps(scenario, built) };
  };

  it.each(fights)('deals and lasts what simulate’s fight does: %s', (_, setup) => {
    const { totals, alone } = both(setup);
    expect(alone).toStrictEqual(totals);
  });

  it('has fights with ticks and a kill among them', () => {
    const { totals } = both(fights[2][1]);
    expect(totals.dot).toBeGreaterThan(0);
    expect(totals.timeToKill).toBeLessThan(20);
  });
});
