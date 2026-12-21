import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { simulate } from '#engine/api.ts';
import { buildMetrics } from '#engine/metrics/buildMetrics.ts';
import type { Factor } from '#engine/trace/hitTrace.ts';

import { realLibrary as library } from './realAttack.ts';

type Setup = {
  readonly weaponId: string;
  readonly modules?: readonly string[];
  readonly health?: number;
  readonly head?: number;
};

/** A rank 30 weapon's first attack at a level 1 Lancer, every switch at its most. */
const attackOf = ({ weaponId, modules = [], health, head = 0 }: Setup) => {
  const build = {
    ...scenario.build,
    weaponId,
    modules: modules.map((moduleId) => ({ moduleId })),
    conditionals: { all: 'on', overrides: [] },
    ...(health === undefined ? {} : { player: { health } }),
  };
  const enemy = { ...scenario.enemy, id: 'lancer', level: 1 };
  const aim = { head, body: 1 - head };
  return must(
    buildMetrics(scenarioSchema.parse({ ...scenario, build, enemy, aim }), library).byAttack[0],
    'An attack',
  );
};

type Stats = ReturnType<typeof attackOf>['stats'];
type Read = (stats: Stats) => number;

const critChance: Read = ({ critChance }) => critChance.value;
const statusChance: Read = ({ statusChance }) => statusChance.value;
const multishot: Read = ({ multishot }) => multishot.value;
const reloadTime: Read = ({ reloadTime }) => must(reloadTime, 'A reload').value;

/** The stat with the augment over the stat without it. */
const ratioOf = ({ weaponId, modules = [], health }: Setup, read: Read) =>
  read(attackOf({ weaponId, modules, ...(health === undefined ? {} : { health }) }).stats) /
  read(attackOf({ weaponId }).stats);

/** Whether Hata-Satya raises a hit of a fight. */
const isRaised = ({ factors }: { readonly factors: readonly Factor[] }) =>
  factors.some(({ effects }) => effects.some(({ source }) => source.id === 'hata-satya'));

describe('the augments on a trigger, at their most (their pages, ABA-523)', () => {
  it.each([
    {
      id: 'biotic-rounds',
      weaponId: 'ax-52',
      stat: 'status chance',
      read: statusChance,
      ratio: 2.5,
    },
    {
      id: 'leaded-gas',
      weaponId: 'vesper-77',
      stat: 'status chance',
      read: statusChance,
      ratio: 4,
    },
    {
      id: 'critical-precision',
      weaponId: 'tiberon',
      stat: 'critical chance',
      read: critChance,
      ratio: 6,
    },
    {
      id: 'exposing-harpoon',
      weaponId: 'harpak',
      stat: 'critical chance',
      read: critChance,
      ratio: 4,
    },
    {
      id: 'critical-mutation',
      weaponId: 'catabolyst',
      stat: 'critical chance at 10 kills',
      read: critChance,
      ratio: 4,
    },
    { id: 'clip-delegation', weaponId: 'sobek', stat: 'multishot', read: multishot, ratio: 3.25 },
    {
      id: 'clip-delegation',
      weaponId: 'sobek',
      stat: 'status chance',
      read: statusChance,
      ratio: 3.25,
    },
    {
      id: 'precision-strike',
      weaponId: 'tonkor',
      stat: 'reload time',
      read: reloadTime,
      ratio: 1 / 2.5,
    },
    {
      id: 'combat-reload',
      weaponId: 'tigris',
      stat: 'reload time',
      read: reloadTime,
      ratio: 1 / 2.2,
    },
  ])('$id gives a $weaponId its $stat', ({ id, weaponId, read, ratio }) => {
    expect(ratioOf({ weaponId, modules: [id] }, read)).toBeCloseTo(ratio, 9);
  });

  it('Zazvat-Kar: +75% ammo efficiency while airborne', () => {
    const { stats } = attackOf({ weaponId: 'akstiletto-prime', modules: ['zazvat-kar'] });
    expect(stats.ammoEfficiency.value).toBeCloseTo(0.75, 9);
  });

  it('Flux Overdrive: +150% status chance, then the swing’s mean, +50.4%, multiplied', () => {
    expect(
      ratioOf({ weaponId: 'flux-rifle', modules: ['flux-overdrive'] }, statusChance),
    ).toBeCloseTo(2.5 * 1.504, 9);
  });

  it('Critical Precision gives the Tiberon Prime’s burst fire alone', () => {
    const attacks = (modules: readonly string[]) =>
      buildMetrics(
        scenarioSchema.parse({
          ...scenario,
          build: {
            ...scenario.build,
            weaponId: 'tiberon-prime',
            modules: modules.map((moduleId) => ({ moduleId })),
            conditionals: { all: 'on', overrides: [] },
          },
          enemy: { ...scenario.enemy, id: 'lancer', level: 1 },
        }),
        library,
      ).byAttack;
    const chance = (modules: readonly string[], attackId: string) =>
      must(
        attacks(modules).find((each) => each.attackId === attackId),
        attackId,
      ).stats.critChance.value;
    expect(chance(['critical-precision'], 'burst') / chance([], 'burst')).toBeCloseTo(6, 9);
    expect(chance(['critical-precision'], 'semi-auto') / chance([], 'semi-auto')).toBeCloseTo(1, 9);
  });
});

describe('Hata-Satya: +1.2% critical chance a hit, gone on a reload (its page, ABA-523)', () => {
  it('raises every hit of a Soma Prime’s fight but the first, and the first after the reload', () => {
    const build = {
      ...scenario.build,
      weaponId: 'soma-prime',
      modules: [{ moduleId: 'hata-satya' }],
      conditionals: { all: 'on', overrides: [] },
    };
    const enemy = { id: 'heavy-gunner', level: 100, steelPath: false, modifiers: [] };
    const fight = { ...scenario, build, enemy, aim: { head: 0, body: 1 }, duration: 20 };
    const { trace } = simulate(scenarioSchema.parse(fight), library);
    const reloaded = trace.findIndex(
      ({ t }, index) => index > 0 && t - (trace[index - 1]?.t ?? 0) > 1,
    );
    expect(reloaded).toBeGreaterThan(1);
    expect(trace.slice(0, reloaded).map(isRaised)).toEqual([
      false,
      ...Array.from({ length: reloaded - 1 }, () => true),
    ]);
    expect(trace.slice(reloaded, reloaded + 2).map(isRaised)).toEqual([false, true]);
  });
});

describe('Deadly Maneuvers: headshot critical chance x5 for the 2 shots after a dodge (T-134, ABA-532)', () => {
  const modules = ['primed-pistol-gambit', 'deadly-maneuvers'];

  it('a Magnus’s 63.1% is 315.7% on a head, so 84.3% red and 15.7% red!, and 63.1% on a body', () => {
    const chances = (head: number) => {
      const { hit } = must(
        attackOf({ weaponId: 'magnus', modules, head }).shots[0]?.shot.hits[0],
        'A hit',
      );
      return hit.tiers.map(({ tier, chance }) => [tier, Number(chance.toFixed(3))]);
    };
    expect(chances(1)).toEqual([
      [3, 0.843],
      [4, 0.157],
    ]);
    expect(chances(0)).toEqual([
      [0, 0.369],
      [1, 0.631],
    ]);
  });

  it('is spent by the first 2 shots of a fight, which never dodges again', () => {
    const build = {
      ...scenario.build,
      weaponId: 'magnus',
      modules: modules.map((moduleId) => ({ moduleId })),
      conditionals: { all: 'on', overrides: [] },
    };
    const enemy = { id: 'heavy-gunner', level: 100, steelPath: false, modifiers: [] };
    const fight = { ...scenario, build, enemy, aim: { head: 1, body: 0 }, duration: 2 };
    const { trace } = simulate(scenarioSchema.parse(fight), library);
    const stacks = trace.map(({ switches = [] }) => switches[0]?.stacks ?? 0);
    expect(stacks.slice(0, 4)).toEqual([1, 1, 0, 0]);
  });
});

describe('Sentient Surge: +60% a tendril, a kill each, at most 4, gone on a reload (its page, ABA-523)', () => {
  it('builds an Ocucor’s tendrils at the kill rate, then loses them at the reload', () => {
    const build = {
      ...scenario.build,
      weaponId: 'ocucor',
      modules: [{ moduleId: 'sentient-surge' }],
      conditionals: { all: 'on', overrides: [] },
    };
    const enemy = { id: 'heavy-gunner', level: 100, steelPath: false, modifiers: [] };
    const fight = {
      ...scenario,
      build,
      enemy,
      aim: { head: 0, body: 1 },
      duration: 20,
      killRate: 2,
    };
    const { trace } = simulate(scenarioSchema.parse(fight), library);
    const tendrils = trace.map(({ switches = [] }) => switches[0]?.stacks ?? 0);
    const reloaded = trace.findIndex(
      ({ t }, index) => index > 0 && t - (trace[index - 1]?.t ?? 0) > 1,
    );
    expect(reloaded).toBeGreaterThan(1);
    expect(tendrils[0]).toBe(0);
    expect(tendrils[reloaded - 1]).toBe(4);
    expect(tendrils[reloaded]).toBeLessThan(2);
  });
});

describe('the augments that scale with the Warframe’s health (their pages, ABA-523)', () => {
  it('Dreadful Killshot: +20% for every 75 health, in whole 20%s, at most 360% from 1,350', () => {
    expect(
      ratioOf({ weaponId: 'basmu', modules: ['dreadful-killshot'], health: 1350 }, statusChance),
    ).toBeCloseTo(4.6, 9);
    expect(
      ratioOf({ weaponId: 'basmu', modules: ['dreadful-killshot'], health: 2000 }, statusChance),
    ).toBeCloseTo(4.6, 9);
    expect(
      ratioOf({ weaponId: 'basmu', modules: ['dreadful-killshot'], health: 700 }, statusChance),
    ).toBeCloseTo(2.8, 9);
  });

  it('Necrophagic Vigor: a full reload drains half of 720 health, 360 for +360%', () => {
    expect(
      ratioOf({ weaponId: 'hema', modules: ['necrophagic-vigor'], health: 720 }, critChance),
    ).toBeCloseTo(4.6, 9);
    expect(
      ratioOf({ weaponId: 'hema', modules: ['necrophagic-vigor'], health: 400 }, critChance),
    ).toBeCloseTo(3, 9);
  });
});

describe('the augments on damage (their pages, ABA-523)', () => {
  const damageOf = (setup: Setup) => {
    const { trace } = must(attackOf(setup).shots[0]?.shot.hits[0], 'A hit').hit;
    return [...trace.perType.values()].reduce((sum, damage) => sum + damage, 0);
  };
  const ratio = (weaponId: string, moduleId: string, head = 0) =>
    damageOf({ weaponId, modules: [moduleId], head }) / damageOf({ weaponId, head });

  it('Range Advantage: +300% while no enemy is within 10 m', () => {
    expect(ratio('akjagara', 'range-advantage')).toBeCloseTo(4, 9);
  });

  it('Eximus Advantage: +600% on an Eximus’s weak point', () => {
    expect(ratio('zylok', 'eximus-advantage')).toBeCloseTo(7, 9);
  });

  it('Pain Points: 10 stacks of +60% weak point damage, 1.5 times on a head: (3 + 9) ÷ 3', () => {
    expect(ratio('athodai', 'pain-points', 1)).toBeCloseTo(4, 9);
  });

  it('Burning Hate: status damage x2.2 on the Hate’s ticks once Heat is on the enemy', () => {
    const { hit } = must(
      attackOf({ weaponId: 'hate', modules: ['burning-hate'] }).shots[0]?.shot.hits[0],
      'A hit',
    );
    const dot = must(hit.trace.dots[0], 'A DoT');
    const statusDamage = dot.factors.find(({ name }) => name === 'statusDamage');
    expect(statusDamage?.value).toBeCloseTo(2.2, 9);
  });

  it('Unseen Dread: +175% critical damage while invisible', () => {
    const multiplier = (modules: readonly string[]) =>
      attackOf({ weaponId: 'dread', modules }).stats.critMultiplier.value;
    expect(multiplier(['unseen-dread']) / multiplier([])).toBeCloseTo(2.75, 9);
  });
});
