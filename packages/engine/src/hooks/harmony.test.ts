import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import type { HitTrace, TickTrace } from '@/trace/hitTrace';
import { attackOf, measureBuild, simulateBuild } from '@/testing/metrics';

const MELEE = { range: 2.9, comboDuration: 5, followThrough: 0.6, stanceClass: 'heavy-blade' };
const HOOK = ['weapon.harmony.collapse'];
const MODES = ['expected', 'montecarlo'] as const;

/** The statuses its page names. */
const COLLAPSED = ['bleed', 'ignite', 'poison', 'tesla-chain', 'gas-cloud'];
const PROCS = COLLAPSED.map((status) => ({ status, count: 1 }));
/** One it doesn't name. */
const VIRAL = { status: 'virus', count: 1 };

/** Big enough that the 1 each tick adds to its seed doesn't show. */
const BASE = { damage: { impact: 1e7 }, ammoCost: 0, statusChance: 0 };
const SWING = attackOf('normal', {
  ...BASE,
  fireRate: 8,
  forcedProcs: [{ status: 'bleed', count: 1 }],
});
const HEAVY = attackOf('heavy', {
  ...BASE,
  trigger: 'charge',
  chargeTime: 0.5,
  afterCharge: 'fireDelay',
  fireRate: 0.05,
  forcedProcs: PROCS,
  flags: ['heavy'],
});

const setupOf = (perkHooks: readonly string[], change: object = {}) => ({
  attacks: [HEAVY],
  weaponChange: { melee: MELEE, perkHooks },
  ...change,
});

type Asked = { readonly mode?: (typeof MODES)[number]; readonly change?: object };

const fight = (perkHooks: readonly string[], { mode = 'expected', change = {} }: Asked = {}) =>
  simulateBuild({ ...setupOf(perkHooks, change), scenario: { duration: 15, mode, runs: 1 } });

const dealtBy = (ticks: readonly TickTrace[], status: string) =>
  ticks
    .filter((tick) => tick.status === status)
    .reduce((sum, { damage, share }) => sum + damage * share, 0);

/** What a status's procs deal in all, by the hits that inflicted them. */
const owedBy = (trace: readonly HitTrace[], status: string) =>
  trace
    .flatMap(({ dots }) => dots)
    .filter((dot) => dot.status === status)
    .reduce((sum, { damage, times, count }) => sum + damage * times.length * count, 0);

const isHeavy = ({ factors }: HitTrace) => factors.some(({ name }) => name === 'combo');

const mostIn = (steps: readonly { readonly value: number }[]) =>
  Math.max(...steps.map(({ value }) => value));

describe('a heavy attack that collapses what is on the enemy (the wiki’s Harmony page, ABA-660)', () => {
  it.each(MODES)('lands each status’s ticks as one, with the hit, in %s', (mode) => {
    const { trace, ticks } = fight(HOOK, { mode });
    const { t } = must(trace[0], 'The heavy attack');
    expect(ticks.map((tick) => [tick.t, tick.status]).sort()).toEqual(
      COLLAPSED.map((status) => [t, status]).sort(),
    );
  });

  it.each(COLLAPSED)('deals in it what %s’s ticks deal one by one', (status) => {
    const [whole, apart] = [fight(HOOK).ticks, fight([]).ticks];
    expect(apart.filter((tick) => tick.status === status).length).toBeGreaterThan(1);
    expect(dealtBy(whole, status) / dealtBy(apart, status)).toBeCloseTo(1, 5);
  });

  it('ends their stacks, and leaves any other status’s', () => {
    const change = { attacks: [{ ...HEAVY, forcedProcs: [...PROCS, VIRAL] }] };
    const mostOf = (perkHooks: readonly string[]) =>
      new Map(
        fight(perkHooks, { change }).timeline.statuses.map(({ status, steps }) => [
          status,
          mostIn(steps),
        ]),
      );
    const [whole, apart] = [mostOf(HOOK), mostOf([])];
    expect([whole.get('virus'), apart.get('virus')]).toEqual([1, 1]);
    expect(COLLAPSED.map((status) => whole.get(status))).toEqual(COLLAPSED.map(() => 0));
    expect(COLLAPSED.map((status) => apart.get(status))).toEqual(COLLAPSED.map(() => 1));
  });

  it('takes the ticks left of the stacks from before it, which don’t land again', () => {
    const swings = {
      attacks: [SWING, HEAVY],
      build: { heavyAt: 2 },
      scenario: { duration: 3.2, mode: 'expected', runs: 1 },
    };
    const { trace, ticks } = simulateBuild(setupOf(HOOK, swings));
    const last = must(trace.at(-1), 'The heavy attack');
    expect(trace.filter(isHeavy)).toEqual([last]);
    expect(ticks.filter(({ t }) => t < last.t).length).toBeGreaterThan(0);
    expect(dealtBy(ticks, 'bleed') / owedBy(trace, 'bleed')).toBeCloseTo(1, 5);
    expect(Math.max(...ticks.map(({ t }) => t))).toBe(last.t);
  });

  it('is only its heavy attacks: a normal one’s procs tick as ever', () => {
    const swing = { attacks: [{ ...SWING, fireRate: 0.05 }] };
    expect(fight(HOOK, { change: swing }).ticks).toEqual(fight([], { change: swing }).ticks);
  });

  it('deals the same in closed form, whose procs say that they land at once', () => {
    const [whole, apart] = [HOOK, []].map((hooks) => measureBuild(setupOf(hooks)));
    expect(whole?.perShot).toBe(apart?.perShot);
    const atOnce = whole?.trace[0]?.dots.filter((dot) => dot.atOnce).map(({ status }) => status);
    expect(atOnce?.sort()).toEqual([...COLLAPSED].sort());
    expect(apart?.trace[0]?.dots.some((dot) => dot.atOnce)).toBe(false);
  });
});
