import type { Proc } from '@abacus/data/schema/status';
import { describe, expect, it } from 'vitest';

import { DEFAULT_ASSUMPTIONS } from '@/assumptions';
import { mod } from '@/testing/build';
import { attackOf, measureBuild } from '@/testing/metrics';

import { onImpact, pointAttraction } from './impactProcs';

const context = (change: object = {}) => ({
  stacks: new Map<string, number>(),
  basesOf: new Map<string, readonly string[]>(),
  pellets: 1,
  fireRate: 8,
  weakPoint: false,
  attackTags: new Set<string>(),
  share: 1,
  assumptions: DEFAULT_ASSUMPTIONS,
  ...change,
});

const bleedOf = (procs: readonly Proc[], change: object = {}) =>
  onImpact('bleed')(context(change), procs)[0]?.count ?? 0;

const IMPACT = { status: 'knockback', count: 1 };

describe('Internal Bleeding, Hemorrhage and Magnetic Welt (each mod’s page, ABA-505)', () => {
  it('gives an Impact proc a 35% chance of the status, x2 below a fire rate of 2.5', () => {
    expect(bleedOf([IMPACT])).toBeCloseTo(0.35, 12);
    expect(bleedOf([IMPACT], { fireRate: 2.5 })).toBeCloseTo(0.35, 12);
    expect(bleedOf([IMPACT], { fireRate: 2.4 })).toBeCloseTo(0.7, 12);
    expect(onImpact('disrupt')(context(), [IMPACT])).toEqual([{ among: ['disrupt'], count: 0.35 }]);
  });

  it('makes one at most a hit, however many Impact procs, and none where it procs the status', () => {
    expect(bleedOf([{ status: 'knockback', count: 3 }])).toBeCloseTo(0.35, 12);
    expect(bleedOf([{ status: 'knockback', count: 0.5 }])).toBeCloseTo(0.175, 12);
    expect(bleedOf([IMPACT, { status: 'bleed', count: 1 }])).toBe(0);
    expect(bleedOf([{ status: 'bleed', count: 1 }])).toBe(0);
  });

  it('scales the chance by the rank', () => {
    expect(bleedOf([IMPACT], { share: 0.5 })).toBeCloseTo(0.175, 12);
  });

  it('internal bleeding at rank 2 of 5 gives an Impact hit 0.175 bleed procs', () => {
    const BLEEDING = mod('internal-bleeding', [], {
      rank: { max: 5, perRank: 'linear' },
      hooks: ['mod.internal-bleeding'],
    });
    const attacks = [attackOf('normal', { damage: { impact: 100 }, statusChance: 1 })];
    const build = { modules: [{ moduleId: 'internal-bleeding', rank: 2 }] };
    const [hit] = measureBuild({ attacks, modules: [BLEEDING], build }).trace;
    const procs = new Map(hit?.procs.map(({ status, count }) => [status, count]));
    expect(procs.get('bleed')).toBeCloseTo(0.175, 12);
    expect(hit?.hooks).toEqual([{ id: 'mod.internal-bleeding', fields: ['procs'] }]);
  });
});

describe('Point Attraction (its page, ABA-505)', () => {
  it('gives a weak point hit a Void proc, and a body hit none', () => {
    expect(pointAttraction(context({ weakPoint: true }))).toEqual([
      { among: ['bullet-attractor'], count: 1 },
    ]);
    expect(pointAttraction(context())).toEqual([]);
  });

  it('point attraction procs Void on the dummy’s head, not its body', () => {
    const ATTRACTION = mod('point-attraction', [], { hooks: ['mod.point-attraction'] });
    const voidOn = (aim: object) => {
      const [hit] = measureBuild({ modules: [ATTRACTION], scenario: { aim } }).trace;
      return hit?.procs.find(({ status }) => status === 'bullet-attractor')?.count ?? 0;
    };
    expect(voidOn({ head: 1, body: 0 })).toBe(1);
    expect(voidOn({ head: 0, body: 1 })).toBe(0);
  });
});
