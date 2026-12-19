import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { reachesTarget } from '@/resolve/factors/rangeFactor';
import { add, mod, SPLIT_CHAMBER } from '@/testing/build';
import { groupSetupOf } from '@/testing/group';
import { AOE, attackOf, BLAST, GRENADE, measureBuild, simulateBuild } from '@/testing/metrics';
import type { HitTrace } from '@/trace/hitTrace';

const aimOf = (miss: number, change: object = {}) => ({
  aim: { head: 0, body: 1, ...(miss > 0 ? { miss } : {}), ...change },
});

/** 45 shots of 100 damage, 8 a second, each sure to bleed, with 1.9 pellets. */
const BLEEDING = {
  attacks: [attackOf('normal', { damage: { slash: 100 }, statusChance: 1 })],
  modules: [SPLIT_CHAMBER],
};

const dealtIn = (scenario: object, setup: object = BLEEDING) =>
  simulateBuild({ ...setup, scenario });

describe('shots that miss in closed form (BIBLE §18)', () => {
  const at = (miss: number, change: object = {}) =>
    measureBuild({ ...BLEEDING, scenario: aimOf(miss, change) });

  it('a fifth of them leave 80% of the damage and the procs, at the same rate of fire', () => {
    const [all, missing] = [at(0), at(0.2)];
    expect(missing.perShot / all.perShot).toBeCloseTo(0.8, 9);
    expect(missing.burstDps / all.burstDps).toBeCloseTo(0.8, 9);
    expect(missing.sustainedDps / all.sustainedDps).toBeCloseTo(0.8, 9);
    expect(missing.dot.perShot / all.dot.perShot).toBeCloseTo(0.8, 9);
  });

  it('leave as much of a head’s share as of a body’s', () => {
    const halves = { head: 0.5, body: 0.5 };
    expect(at(0.2, halves).perShot / at(0, halves).perShot).toBeCloseTo(0.8, 9);
  });

  it('are the landing factor of the burst DPS’s factors', () => {
    const factors = at(0.2).burstFactors;
    expect(factors.find(({ name }) => name === 'landing')?.value).toBeCloseTo(0.8, 9);
    const product = factors.reduce((all, { value }) => all * value, 1);
    expect(product).toBeCloseTo(at(0.2).burstDps, 6);
  });

  it('deal nothing at all where every shot misses', () => {
    expect(at(1).perShot).toBe(0);
    expect(at(1).warnings.filter(({ code }) => code === 'missesTarget')).toEqual([]);
  });
});

describe('shots that miss in a fight (BIBLE §18)', () => {
  it('leave 80% of the damage of a magazine and its bleeds, which takes as long', () => {
    const all = dealtIn({ ...aimOf(0), duration: 14 });
    const missing = dealtIn({ ...aimOf(0.2), duration: 14 });
    expect(missing.direct / all.direct).toBeCloseTo(0.8, 9);
    expect(missing.dot / all.dot).toBeCloseTo(0.8, 3);
    const shotsOf = ({ trace }: typeof all) => [...new Set(trace.map(({ t }) => t))];
    expect(shotsOf(missing)).toEqual(shotsOf(all));
  });

  it('take a level 1 grunt’s killer 1 ÷ 0.8 as long', () => {
    const slow = { attacks: [attackOf('normal', { statusChance: 0, damage: { impact: 1 } })] };
    const kill = (miss: number) =>
      simulateBuild({
        ...groupSetupOf({ ...slow, scenario: { ...aimOf(miss), duration: 600 } }),
      }).timeToKill ?? 0;
    expect(kill(0)).toBeGreaterThan(5);
    expect(kill(0.2) / kill(0)).toBeCloseTo(1.25, 1);
  });

  it('are drawn pellet by pellet in a Monte Carlo run, and come to 80% on average', () => {
    const drawn = { ...aimOf(0.2), mode: 'montecarlo', seed: 3, duration: 5, runs: 60 };
    const expected = dealtIn({ ...aimOf(0.2), duration: 5 });
    const { direct, trace } = dealtIn(drawn);
    expect(direct / expected.direct).toBeGreaterThan(0.97);
    expect(direct / expected.direct).toBeLessThan(1.03);
    const missed = trace.filter((hit) => !reachesTarget(hit.factors));
    expect(missed.length / trace.length).toBeGreaterThan(0.1);
    expect(missed.length / trace.length).toBeLessThan(0.3);
    expect(missed.flatMap(({ procs }) => procs)).toEqual([]);
  });
});

/** The stacks or count a hit was at, by the second's hits. */
const last = <Value>(values: readonly Value[]) => must(values.at(-1), 'The last hit');

describe('what a shot that misses doesn’t count for (BIBLE §18)', () => {
  const buffOn = (trigger: string) =>
    mod('buff', [
      add('damage.base', 1, {
        condition: {
          trigger,
          target: 'self',
          stacks: { max: 100, perTrigger: 1, decay: 'all', duration: 60 },
        },
      }),
    ]);
  const stacksAfter = (trigger: string, miss: number, attack: object = {}) =>
    last(
      simulateBuild({
        modules: [buffOn(trigger)],
        attacks: [attackOf('normal', { fireRate: 2, statusChance: 0, ...attack })],
        build: { conditionals: { all: 'off', overrides: [] } },
        scenario: { ...aimOf(miss), duration: 5.1 },
      }).trace,
    ).switches?.[0]?.stacks ?? 0;

  it.each([
    ['a hitscan shot that hits', 'onHit', {}],
    ['a projectile that hits', 'onHit', { shotType: 'projectile', projectileSpeed: 1000 }],
    ['a crit', 'onCrit', { critChance: 1, flags: ['canCrit'] }],
  ])('%s earns its stack on the half that land', (_, trigger, attack) => {
    expect(stacksAfter(trigger, 0, attack)).toBeCloseTo(10, 6);
    expect(stacksAfter(trigger, 0.5, attack)).toBeCloseTo(5, 6);
    expect(stacksAfter(trigger, 1, attack)).toBe(0);
  });

  it('a shot of two pellets hits as likely as one of them does', () => {
    expect(stacksAfter('onHit', 0.5, { multishot: 2 })).toBeCloseTo(7.5, 6);
  });

  const countOf = ({ factors }: HitTrace, name: string) =>
    factors.find((each) => each.name === name)?.value;

  it('a sniper rifle’s counter drops by one on a miss, as its page says', () => {
    const at = (miss: number) =>
      last(
        simulateBuild({
          attacks: [attackOf('normal', { fireRate: 1, statusChance: 0 })],
          weaponChange: { sniperCombo: { minHits: 5, reset: 60 } },
          build: { aiming: true },
          scenario: { ...aimOf(miss), duration: 9.5 },
        }).trace,
      );
    expect(countOf(at(0), 'sniperCombo')).toBe(1.5);
    expect(countOf(at(0.5), 'sniperCombo') ?? 1).toBe(1);
  });

  it('no extra hit comes of it, not even a flat one', () => {
    const flat = mod('flat', [], {
      spawns: [
        {
          ...{ id: 'bolt', damageType: 'heat', pct: 1, flat: 750 },
          ...{ procRule: 'never', critRule: 'never', factionRule: 'once' },
        },
      ],
    });
    const extrasAt = (miss: number) =>
      simulateBuild({ modules: [flat], scenario: { ...aimOf(miss), duration: 1 } }).trace.filter(
        ({ extraOf }) => extraOf !== undefined,
      ).length;
    expect(extrasAt(0)).toBeGreaterThan(0);
    expect(extrasAt(1)).toBe(0);
  });
});

describe('the explosion of a shot that misses (BIBLE §18)', () => {
  const QUIET = { statusChance: 0 };
  const LINE = { ...BLAST, ...QUIET, aoe: { ...AOE, curve: 'linear' } };
  const perShot = (aim: object, attacks: readonly object[]) =>
    measureBuild({ attacks, scenario: aim }).perShot;
  const alone = { ...GRENADE, ...QUIET, linkedAttacks: [] };
  const grenade = perShot(aimOf(0), [alone]);
  const blast = perShot(aimOf(0), [{ ...GRENADE, ...QUIET }, LINE]) - grenade;

  it('reaches no one unless the scenario says how far off it lands, then falls off to it', () => {
    const shell = [{ ...GRENADE, ...QUIET }, LINE];
    expect(perShot(aimOf(0.2), shell)).toBeCloseTo(0.8 * (grenade + blast), 6);
    // 2 m into a 4 m radius, on a line to half: three quarters of the fifth that miss.
    const near = aimOf(0.2, { missBy: 2 });
    expect(perShot(near, shell)).toBeCloseTo(0.8 * (grenade + blast) + 0.2 * 0.75 * blast, 0);
  });

  /** A brute 10 m away, with one 3 m short of it and one 3 m behind. */
  const placed = [10, 7, 13].map((y) => ({ id: 'brute', x: 0, y }));
  const takenAt = (aim: object, mode: string, attacks: readonly object[] = [alone, LINE]) =>
    must(
      simulateBuild({
        ...groupSetupOf({
          attacks: [{ ...must(attacks[0], 'A shot'), fireRate: 8 }, ...attacks.slice(1)],
          scenario: {
            ...aim,
            mode,
            duration: 0.1,
            group: { placed, targeting: { rule: 'density', radius: 4 } },
          },
        }),
      }).timeline.group,
      'A group fight',
    ).enemies.map(({ taken }) => taken.asTarget + taken.splash);

  it('reaches the enemies within its radius of where it lands, toward the player', () => {
    const shell = [{ ...GRENADE, ...QUIET }, LINE];
    const [, front = 0, behind = 0] = takenAt(aimOf(0), 'expected', shell);
    expect(front).toBeCloseTo(behind, 6);
    const missed = takenAt(aimOf(1, { missBy: 2 }), 'expected', shell);
    expect(missed[1]).toBeGreaterThan(front);
    expect(missed[2]).toBe(0);
    expect(takenAt(aimOf(1), 'expected', shell)).toEqual([0, 0, 0]);
  });

  it('only a headshot sets off goes off on the heads that are hit alone, on others too', () => {
    const shell = (onHeadshot: object) => [
      { ...GRENADE, ...QUIET },
      { ...LINE, ...onHeadshot },
    ];
    const at = (miss: number, change: object = { onHeadshot: true }) =>
      takenAt(aimOf(miss, { head: 0.5, body: 0.5, missBy: miss }), 'expected', shell(change))[1];
    const every = at(0, {}) ?? 0;
    expect(every).toBeGreaterThan(0);
    expect(at(0)).toBeCloseTo(every / 2, 6);
    expect(at(0.5)).toBeCloseTo(every / 4, 6);
    expect(at(1)).toBe(0);
  });

  it('a shot that misses goes through to no one: half of them leave half of the punch-through', () => {
    const through = [{ ...alone, punchThrough: 1 }];
    const [, , behind = 0] = takenAt(aimOf(0), 'expected', through);
    expect(behind).toBeGreaterThan(0);
    expect(takenAt(aimOf(0.5), 'expected', through)[2]).toBeCloseTo(behind / 2, 6);
    expect(takenAt(aimOf(1), 'montecarlo', through)).toEqual([0, 0, 0]);
  });
});
