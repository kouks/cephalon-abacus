import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { add, mod } from '@/testing/build';
import { AOE, BLAST, GRENADE, attackOf, measureBuild, simulateBuild } from '@/testing/metrics';

/** Secondary Enervate at rank 5: +10% flat critical chance a hit, gone after 6 big crits (its wiki page). */
const ENERVATE = mod('secondary-enervate', [
  add('crit.chanceFlat', 0.1, {
    op: 'ADD',
    condition: {
      trigger: 'onHitTogether',
      target: 'self',
      stacks: { max: 30, perTrigger: 1, decay: 'all', resetOn: 'onBigCrit', resetAfter: 6 },
    },
  }),
]);

/** A projectile at 0% critical chance that can crit, 4 shots a second, and its blast 0.7 s after it. */
const fight = (blast: object = { explosionDelay: 0.7 }) =>
  simulateBuild({
    modules: [ENERVATE],
    attacks: [
      attackOf('grenade', {
        ...GRENADE,
        ...{ shotType: 'projectile', projectileSpeed: 100 },
        ...{ critChance: 0, critMultiplier: 2, fireRate: 4 },
      }),
      { ...BLAST, critMultiplier: 2, flags: ['isAoE', 'canCrit'], ...blast },
    ],
    build: { conditionals: { all: 'off', overrides: [] } },
    scenario: { duration: 3 },
  }).trace;

type Hit = ReturnType<typeof fight>[number];

const stacksOf = ({ switches = [] }: Hit) => switches[0]?.stacks;

const shotsOf = (trace: readonly Hit[]) => trace.filter(({ firedAt }) => firedAt === undefined);

describe('a delayed explosion (ABA-412)', () => {
  const trace = fight();
  const grenades = shotsOf(trace);
  const blasts = trace.filter(({ firedAt }) => firedAt !== undefined);

  it('goes off its delay after the shot that set it off, numbered after its pellets', () => {
    const grenade = must(grenades[0], 'No shot');
    const blast = must(blasts[0], 'No explosion');
    expect(blast.firedAt).toBe(grenade.t);
    expect(blast.t).toBeCloseTo(grenade.t + 0.7, 9);
    expect(blast.pellet).toBe(grenade.pellet + 1);
  });

  it('lands at the stacks its shot fired at, not at those it meets (Pavel)', () => {
    const fired = new Map(grenades.map((hit) => [hit.t, stacksOf(hit)]));
    expect(blasts.length).toBeGreaterThan(5);
    for (const blast of blasts) expect(stacksOf(blast)).toBe(fired.get(blast.firedAt ?? -1));
  });

  it('counts as a hit when it goes off: Secondary Enervate gains its stack then', () => {
    expect(grenades.slice(0, 6).map(stacksOf)).toEqual([0, 1, 2, 4, 6, 8]);
    const together = new Map(fight({}).map((hit) => [hit.t, stacksOf(hit)]));
    expect([...together.values()].slice(0, 6)).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it('goes off with its shot without a delay', () => {
    expect(fight({}).every(({ firedAt }) => firedAt === undefined)).toBe(true);
  });
});

describe('an attack that repeats (ABA-463)', () => {
  const REPEATS = { repeats: { count: 3, every: 1 } };

  it('lands with its shot, then once a second after it, as Tysis’s DoT ticks do', () => {
    const trace = fight(REPEATS);
    const first = must(trace[0], 'No shot');
    const blasts = trace.filter(
      (hit) => hit.perType.has('blast') && (hit.firedAt ?? hit.t) === first.t,
    );
    expect(blasts.map(({ t }) => t - first.t)).toEqual([0, 1, 2]);
    expect(blasts.map(({ firedAt }) => firedAt)).toEqual([undefined, first.t, first.t]);
  });

  it('counts each of its hits in a shot’s expected damage', () => {
    const perShot = (blast: object, links: readonly string[] = ['blast']) =>
      measureBuild({
        attacks: [
          { ...GRENADE, linkedAttacks: links },
          { ...BLAST, ...blast },
        ],
      }).perShot;
    const grenade = perShot({}, []);
    const blast = perShot({}) - grenade;
    expect(blast).toBeGreaterThan(0);
    expect(perShot(REPEATS)).toBeCloseTo(grenade + 3 * blast, 9);
  });
});

describe('what only one is out of at a time: the Alternoxes’ sphere (its page, ABA-466)', () => {
  const PULSE = attackOf('pulse', {
    ...{ shotType: 'aoe', aoe: AOE, flags: ['isAoE'], damage: { electricity: 50 } },
    ...{ explosionDelay: 1, repeats: { count: 10, every: 1 }, untilNextShot: true },
  });
  const sphere = (fireRate: number) => ({
    attacks: [
      attackOf('contact', { fireRate, linkedAttacks: ['pulse', 'blast'] }),
      PULSE,
      { ...BLAST, explosionDelay: 10, untilNextShot: true },
    ],
    scenario: { duration: 12 },
  });
  const timesOf = (fireRate: number, type: 'electricity' | 'blast') =>
    simulateBuild(sphere(fireRate))
      .trace.filter(({ perType }) => perType.has(type))
      .map(({ t, firedAt }) => [t, firedAt]);

  it('pulses until the next shot, which sets off its explosion there and then', () => {
    expect(timesOf(0.4, 'electricity').slice(0, 4)).toEqual([
      ...[1, 2].map((t) => [t, 0]),
      ...[3.5, 4.5].map((t) => [t, 2.5]),
    ]);
    expect(timesOf(0.4, 'blast').slice(0, 2)).toEqual([
      [2.5, 0],
      [5, 2.5],
    ]);
  });

  it('pulses all its time and explodes by itself where no shot comes before', () => {
    expect(timesOf(0.05, 'electricity').map(([t]) => t)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(timesOf(0.05, 'blast')).toEqual([[10, 0]]);
  });

  it('counts the pulses before the next shot alone in a shot’s expected damage', () => {
    const hits = (fireRate: number) =>
      measureBuild(sphere(fireRate)).byAttack[0]?.shots.map(({ attackId }) => attackId);
    expect(hits(0.4)).toEqual(['contact', 'pulse', 'pulse', 'blast']);
    expect(hits(2)).toEqual(['contact', 'blast']);
  });
});

describe('an attack only a headshot sets off (ABA-458)', () => {
  const HEAD = { aim: { head: 0.25, body: 0.75 } };
  const GATED = { onHeadshot: true };

  it('counts as often as the aim hits the head in a shot’s expected damage', () => {
    const perShot = (blast: object, links: readonly string[] = ['blast']) =>
      measureBuild({
        attacks: [
          { ...GRENADE, linkedAttacks: links },
          { ...BLAST, ...blast },
        ],
        scenario: HEAD,
      }).perShot;
    const grenade = perShot({}, []);
    const blast = perShot({}) - grenade;
    expect(blast).toBeGreaterThan(0);
    expect(perShot(GATED)).toBeCloseTo(grenade + 0.25 * blast, 9);
  });

  it('lands as that share of a blast in a fight, and on about that share of shots drawn', () => {
    const fightAt = (scenario: object) =>
      simulateBuild({
        attacks: [GRENADE, { ...BLAST, ...GATED }],
        scenario: { ...HEAD, duration: 10, ...scenario },
      }).trace;
    const blasts = (trace: readonly Hit[]) => trace.filter((hit) => hit.perType.has('blast'));
    const shares = blasts(fightAt({})).map(({ share }) => share);
    expect(shares.length).toBeGreaterThan(20);
    expect(new Set(shares)).toEqual(new Set([0.25]));
    const drawn = fightAt({ mode: 'montecarlo', seed: 7 });
    const landed = blasts(drawn).length / drawn.filter((hit) => hit.perType.has('impact')).length;
    expect(blasts(drawn).every(({ share }) => share === undefined)).toBe(true);
    expect(landed).toBeGreaterThan(0.15);
    expect(landed).toBeLessThan(0.35);
  }, 30_000);

  it('never goes off where the aim hits no head', () => {
    const trace = simulateBuild({ attacks: [GRENADE, { ...BLAST, ...GATED }] }).trace;
    expect(trace.length).toBeGreaterThan(0);
    expect(trace.some((hit) => hit.perType.has('blast'))).toBe(false);
  });
});
