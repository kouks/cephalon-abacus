import { describe, expect, it } from 'vitest';

import { mergedCounts } from '@/resolve/merged';
import { attackOf, measureBuild, simulateBuild } from '@/testing/metrics';
import type { HitTrace } from '@/trace/hitTrace';

/** The test rifle as a beam: crits half the time, bleeds a third of the time, multishot 2. */
const flags = ['canCrit', 'mergeMultishotHits'];
const BEAM = attackOf('normal', {
  damage: { impact: 50, slash: 50 },
  critChance: 0.5,
  critMultiplier: 2,
  statusChance: 1 / 3,
  multishot: 2,
  flags,
});
const PELLETS = { ...BEAM, flags: ['canCrit'] };

const multishotOf = ({ factors }: HitTrace) =>
  factors.find(({ name }) => name === 'multishot')?.value;

/** The seed of every DoT a fight's hits inflict. */
const seedsOf = (trace: readonly HitTrace[]) =>
  trace.flatMap(({ dots }) => dots.map(({ seed }) => seed));

const bleedOf = ({ procs }: HitTrace) => procs.find(({ status }) => status === 'bleed')?.count;

describe('how many pellets a beam’s hit merges (the wiki’s Multishot page)', () => {
  it('is its whole multishot, or one more as likely as the rest', () => {
    expect([...mergedCounts(2.5)]).toEqual([
      [2, 0.5],
      [3, 0.5],
    ]);
    expect([...mergedCounts(2)]).toEqual([[2, 1]]);
    expect([...mergedCounts(1.25)]).toEqual([
      [1, 0.75],
      [2, 0.25],
    ]);
  });
});

describe('a beam’s multishot in the closed form (BIBLE §6)', () => {
  const merged = measureBuild({ attacks: [BEAM] });
  const apart = measureBuild({ attacks: [PELLETS] });
  const [hit] = merged.trace;
  const [pellet] = apart.trace;

  it('hits once with the sum of its pellets, which deals what they did apart', () => {
    expect(merged.trace).toHaveLength(1);
    expect(hit && multishotOf(hit)).toBe(2);
    expect(merged.perShot).toBeCloseTo(apart.perShot, 9);
  });

  it('rolls its procs on the summed status chance', () => {
    expect(hit && bleedOf(hit)).toBeCloseTo(2 * (pellet ? (bleedOf(pellet) ?? 0) : 0), 9);
  });

  it('seeds its DoTs with the summed hit, so they deal about twice as much', () => {
    expect(seedsOf(merged.trace)).toEqual(seedsOf(apart.trace).map((seed) => seed * 2));
    expect(merged.dot.perShot / apart.dot.perShot).toBeGreaterThan(1.9);
  });

  it('is a mix of the counts it can sum, as likely as each', () => {
    const { trace } = measureBuild({ attacks: [{ ...BEAM, multishot: 2.5 }] });
    expect(trace.map(multishotOf)).toEqual([2, 3]);
  });

  it('forces its procs once a hit, not once a pellet', () => {
    const forced = { statusChance: 0, forcedProcs: [{ status: 'bleed', count: 1 }] };
    const [one] = measureBuild({ attacks: [{ ...BEAM, ...forced }] }).trace;
    expect(one && bleedOf(one)).toBe(1);
  });
});

describe('a beam’s multishot in a fight (BIBLE §6, §9)', () => {
  it('hits once a shot, with its pellets summed', () => {
    const { trace } = simulateBuild({ attacks: [BEAM], scenario: { duration: 1 } });
    expect(trace.every(({ pellet }) => pellet === 0)).toBe(true);
    expect(trace.every((hit) => multishotOf(hit) === 2)).toBe(true);
  });

  it('draws each hit with one of the counts it can sum', () => {
    const scenario = { duration: 1, mode: 'montecarlo', seed: 5, runs: 1 };
    const { trace } = simulateBuild({ attacks: [{ ...BEAM, multishot: 2.5 }], scenario });
    expect(new Set(trace.map(multishotOf))).toEqual(new Set([2, 3]));
    expect(trace.every(({ pellet }) => pellet === 0)).toBe(true);
  });
});
