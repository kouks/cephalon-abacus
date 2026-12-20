import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { simulate } from '#engine/api.ts';
import { buildMetrics } from '#engine/metrics/buildMetrics.ts';

import { realLibrary as library } from './realAttack.ts';

type Setup = {
  readonly weaponId: string;
  readonly modules: readonly string[];
  readonly build?: object;
  readonly scenario?: object;
};

const DUMMY = { id: 'neutral-dummy', level: 1, steelPath: false, modifiers: [] };

const parse = ({ weaponId, modules, build = {}, scenario: change = {} }: Setup) =>
  scenarioSchema.parse({
    ...scenario,
    build: {
      ...scenario.build,
      weaponId,
      modules: modules.map((moduleId) => ({ moduleId })),
      conditionals: { all: 'off', overrides: [] },
      ...build,
    },
    enemy: DUMMY,
    aim: { head: 0, body: 1 },
    ...change,
  });

const modesOf = (setup: Setup) => buildMetrics(parse(setup), library).byAttack;

const modeOf = (setup: Setup, id: string) =>
  must(
    modesOf(setup).find(({ attackId }) => attackId === id),
    id,
  );

describe('Wild Frenzy: the rest of the magazine in one burst (its page, ABA-535)', () => {
  it('is a firing mode of both Grakatas with the mod on, and of neither without', () => {
    for (const weaponId of ['grakata', 'prisma-grakata']) {
      const idsWith = (modules: readonly string[]) =>
        modesOf({ weaponId, modules }).map(({ attackId }) => attackId);
      expect(idsWith(['wild-frenzy'])).toEqual(['normal', 'wild-frenzy']);
      expect(idsWith([])).toEqual(['normal']);
    }
  });

  it('fires 80 a second on both, whatever the fire rate mods say, which keep their other bonus', () => {
    for (const weaponId of ['grakata', 'prisma-grakata']) {
      const modules = ['wild-frenzy', 'speed-trigger', 'critical-delay'];
      const { rates, stats } = modeOf({ weaponId, modules }, 'wild-frenzy');
      expect(rates.effectiveFireRate).toBeCloseTo(80, 9);
      expect(stats.critChance.value).toBeGreaterThan(0.25);
    }
  });

  it('takes nothing that needs aiming, where the primary fire does', () => {
    const modules = ['wild-frenzy', 'argon-scope'];
    const on = { aiming: true, conditionals: { all: 'on', overrides: [] } };
    const critOf = (id: string) =>
      modeOf({ weaponId: 'grakata', modules, build: on }, id).stats.critChance.value;
    expect(critOf('normal')).toBeCloseTo(0.25 * 2.35, 9);
    expect(critOf('wild-frenzy')).toBe(0.25);
  });
});

/** The base and crit factors of each of the Battacor's discharges, through this many enemies in a line. */
const dischargesThrough = (enemies: number) => {
  const placed = Array.from({ length: enemies }, (_, n) => ({
    id: 'heavy-gunner',
    x: 0,
    y: 10 + n,
  }));
  const { trace } = simulate(
    parse({
      weaponId: 'battacor',
      modules: ['sentient-barrage'],
      build: { attackId: 'secondary-fire' },
      scenario: {
        duration: 2,
        enemy: { ...DUMMY, id: 'heavy-gunner', level: 200, steelPath: true },
        group: { placed, targeting: { rule: 'value' } },
      },
    }),
    library,
  );
  const factorOf = (hit: (typeof trace)[number], name: string) =>
    must(
      hit.factors.find((factor) => factor.name === name),
      name,
    ).value;
  expect(trace).toHaveLength(3 * enemies);
  return trace
    .filter((_, index) => index % enemies === 0)
    .map((hit) => [factorOf(hit, 'base'), Number(factorOf(hit, 'crit').toFixed(2))]);
};

describe('Sentient Barrage: a charge for each enemy the discharge hits (its page, ABA-535)', () => {
  it('no longer explodes, and takes the discharge’s place', () => {
    const shotsIn = (modules: readonly string[]) =>
      modeOf({ weaponId: 'battacor', modules }, 'secondary-fire').shots.length;
    expect(shotsIn([])).toBe(2);
    expect(shotsIn(['sentient-barrage'])).toBe(1);
    const ids = modesOf({ weaponId: 'battacor', modules: ['sentient-barrage'] });
    expect(ids.map(({ attackId }) => attackId)).toEqual(['normal', 'secondary-fire']);
  });

  it('deals its damage once for each enemy the last one hit, up to three', () => {
    const one = [208, 1.68];
    expect(dischargesThrough(1)).toEqual([one, one, one]);
    expect(dischargesThrough(2)).toEqual([one, [416, 1.68], [416, 1.68]]);
  });

  it('gives a full charge of three +300% critical chance and damage: 136% at 12x', () => {
    const full = [624, 15.96];
    expect(dischargesThrough(3)).toEqual([[208, 1.68], full, full]);
  });
});

describe('Primary Darkshot: critical chance while invisible, off Overguard (its page, ABA-535)', () => {
  const darkshot = (trigger: string, state: 'on' | 'off') => ({
    sourceId: 'primary-darkshot',
    trigger,
    state,
  });

  it('gives +300% once a hit is on Overguard, only while invisible', () => {
    const critAt = (invisible: 'on' | 'off') => {
      const overrides = [darkshot('onOverguardHit', 'on'), darkshot('whileInvisible', invisible)];
      const build = { conditionals: { all: 'off', overrides } };
      const setup = { weaponId: 'braton', modules: ['primary-darkshot'], build };
      return modeOf(setup, 'normal').stats.critChance.value;
    };
    expect(critAt('on')).toBeCloseTo(4 * critAt('off'), 9);
  });

  it('is earned by the first hit on Overguard, not by one on health', () => {
    const stacksOn = (enemy: string) => {
      const scenario = {
        duration: 0.2,
        enemy: { ...DUMMY, id: enemy, level: 100, steelPath: true },
      };
      const { trace } = simulate(
        parse({ weaponId: 'braton', modules: ['primary-darkshot'], scenario }),
        library,
      );
      return trace.map(({ switches = [] }) => switches[0]?.stacks);
    };
    expect(stacksOn('lancer-eximus')).toEqual([0, 1]);
    expect(stacksOn('lancer')).toEqual([0, 0]);
  });
});
