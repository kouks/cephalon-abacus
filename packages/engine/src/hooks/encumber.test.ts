import { describe, expect, it } from 'vitest';

import { DEFAULT_ASSUMPTIONS } from '@/assumptions';
import { mod } from '@/testing/build';
import { attackOf, measureBuild } from '@/testing/metrics';

import { encumber } from './encumber';

const context = (pellets: number) => ({
  stacks: new Map<string, number>(),
  basesOf: new Map<string, readonly string[]>(),
  pellets,
  fireRate: 1,
  weakPoint: false,
  attackTags: new Set<string>(),
  share: 1,
  assumptions: DEFAULT_ASSUMPTIONS,
});

const countOf = (pellets: number, procs: number) =>
  encumber(context(pellets), [{ status: 'bleed', count: procs }])[0]?.count ?? 0;

describe('Secondary Encumber (the wiki’s Secondary Encumber page, ABA-306)', () => {
  it('adds a status 24% of the times a hit procs one, at random among 13', () => {
    const [added] = encumber(context(1), [{ status: 'bleed', count: 1 }]);
    expect(added?.count).toBeCloseTo(0.24, 12);
    expect(added?.among).toHaveLength(13);
    expect(added?.among).not.toContain('bullet-attractor');
  });

  it('counts a hit’s chance of a status, and no more than one however many it procs', () => {
    expect(countOf(1, 0.5)).toBeCloseTo(0.12, 12);
    expect(countOf(1, 2)).toBeCloseTo(0.24, 12);
    expect(encumber(context(1), [])).toEqual([]);
  });

  it('makes at most one a shot: 3 pellets that all proc make 1 − 0.76³ of one, a third each', () => {
    expect(3 * countOf(3, 1)).toBeCloseTo(1 - 0.76 ** 3, 12);
  });

  it('secondary encumber gives a hit that procs Impact 0.24 more procs, a 13th of each status', () => {
    const IMPACT = attackOf('normal', { damage: { impact: 100 }, statusChance: 1 });
    const ENCUMBER = mod('secondary-encumber', [], { hooks: ['arcane.secondary-encumber'] });
    const [hit] = measureBuild({ attacks: [IMPACT], modules: [ENCUMBER] }).trace;
    const procs = new Map(hit?.procs.map(({ status, count }) => [status, count]));
    expect(procs.get('knockback')).toBeCloseTo(1 + 0.24 / 13, 12);
    expect(procs.get('virus')).toBeCloseTo(0.24 / 13, 12);
    expect(hit?.hooks).toEqual([{ id: 'arcane.secondary-encumber', fields: ['procs'] }]);
  });
});
