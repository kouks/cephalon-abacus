import { describe, expect, it } from 'vitest';

import { add, mod } from '@/testing/build';
import { attackOf, simulateBuild } from '@/testing/metrics';

import { summaryOf } from './summary';
import type { Tally } from './tally';

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

/** The test rifle, crits that double it half the time, and procs that bleed half the time. */
const RIFLE = attackOf('normal', {
  damage: { impact: 50, slash: 50 },
  critChance: 0.5,
  critMultiplier: 2,
  statusChance: 0.5,
  flags: ['canHeadshot', 'canCrit'],
});

const fight = (scenario: object, modules: readonly { readonly id: string }[] = []) =>
  simulateBuild({ attacks: [RIFLE], modules, scenario: { duration: 2, ...scenario } });

const sumsOf = <What>(entries: readonly (readonly [string, What, number])[]) =>
  new Map(entries.map(([key, what, value]) => [key, { what, value }]));

describe('a fight all told (BIBLE §9)', () => {
  it('shares the damage among its sources as the fight dealt it', () => {
    const { direct, dot, summary } = fight({});
    const total = direct + dot;
    const ticks = summary.sources.filter(({ kind }) => kind === 'ticks');
    expect(summary.sources[0]).toMatchObject({ kind: 'direct' });
    expect((summary.sources[0]?.share ?? 0) * total).toBeCloseTo(direct, 6);
    expect(sum(ticks.map(({ share }) => share)) * total).toBeCloseTo(dot, 6);
    expect(ticks.map((each) => each.kind === 'ticks' && each.status)).toEqual(['bleed']);
  });

  it('shares the hits among the crit tiers they rolled, over every run', () => {
    const { summary } = fight({ mode: 'montecarlo', runs: 50 });
    expect(summary.crits.map(({ tier }) => tier)).toEqual([0, 1]);
    expect(sum(summary.crits.map(({ share }) => share))).toBeCloseTo(1, 9);
    expect(summary.crits[1]?.share).toBeGreaterThan(0.4);
    expect(summary.crits[1]?.share).toBeLessThan(0.6);
  });

  it('has a status the scenario puts on the enemy up all fight, at its stacks', () => {
    const enemy = { id: 'neutral-dummy', level: 1, steelPath: false, modifiers: [] };
    const { summary } = fight({ enemy: { ...enemy, statuses: { virus: 3 } } });
    expect(summary.uptime).toContainEqual({ kind: 'status', status: 'virus', share: 1, stacks: 3 });
  });

  it('has a switch up from the trigger that earns its stacks', () => {
    const condition = {
      trigger: 'onKill',
      target: 'self',
      stacks: { max: 1, perTrigger: 1, decay: 'one', duration: 20 },
    };
    const buff = mod('buff', [add('damage.base', 1, { condition })]);
    const { summary } = fight({ duration: 5, killRate: 1 }, [buff]);
    const up = summary.uptime.find(({ kind }) => kind === 'switch');
    expect(up).toMatchObject({ source: { id: 'buff' }, stacks: 1 });
    expect(up?.share).toBeCloseTo(0.8, 9);
  });

  it('adds every run’s sums together, so a longer run counts for more', () => {
    const virus = { kind: 'status', status: 'virus' } as const;
    const tallies: readonly Tally[] = [
      {
        lasted: 1,
        sources: sumsOf([['direct', { kind: 'direct' }, 100]]),
        tiers: sumsOf([['0', 0, 3]]),
        up: sumsOf([['status:virus', virus, 1]]),
        stacks: sumsOf([['status:virus', virus, 2]]),
      },
      {
        lasted: 3,
        sources: sumsOf([['ticks:bleed', { kind: 'ticks', status: 'bleed' }, 300]]),
        tiers: sumsOf([['1', 1, 1]]),
        up: new Map(),
        stacks: new Map(),
      },
    ];
    expect(summaryOf(tallies)).toEqual({
      sources: [
        { kind: 'ticks', status: 'bleed', share: 0.75 },
        { kind: 'direct', share: 0.25 },
      ],
      crits: [
        { tier: 0, share: 0.75 },
        { tier: 1, share: 0.25 },
      ],
      uptime: [{ ...virus, share: 0.25, stacks: 2 }],
    });
  });
});
