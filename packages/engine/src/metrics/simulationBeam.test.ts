import { describe, expect, it } from 'vitest';

import { attackOf, simulateBuild } from '@/testing/metrics';

const BEAM = { rampStartPct: 0.3, rampTime: 0.6, decayDelay: 0.8, decayTime: 2 };

const rampOf = (factors: readonly { readonly name: string; readonly value: number }[]) =>
  Math.round((factors.find(({ name }) => name === 'ramp')?.value ?? 0) * 1000) / 1000;

describe('a beam in a fight (BIBLE §9, ABA-26)', () => {
  it('ramps its hits from 30% to all of their damage over 0.6 s, which the trace names', () => {
    const { trace } = simulateBuild({
      attacks: [
        attackOf('normal', {
          trigger: 'held',
          shotType: 'continuous',
          beam: BEAM,
          fireRate: 10,
          statusChance: 0,
        }),
      ],
      scenario: { duration: 0.85 },
    });
    const ramps = trace.map(({ t, factors }) => [Math.round(t * 10) / 10, rampOf(factors)]);
    expect(ramps).toEqual([
      [0, 0.3],
      [0.1, 0.417],
      [0.2, 0.533],
      [0.3, 0.65],
      [0.4, 0.767],
      [0.5, 0.883],
      [0.6, 1],
      [0.7, 1],
      [0.8, 1],
    ]);
  });

  it('gives its procs a seed of as much of the damage as it has ramped to, as falloff does', () => {
    const { trace } = simulateBuild({
      attacks: [
        attackOf('normal', {
          trigger: 'held',
          shotType: 'continuous',
          beam: BEAM,
          fireRate: 10,
          statusChance: 1,
          damage: { toxin: 100 },
        }),
      ],
      scenario: { duration: 0.85 },
    });
    const seeds = trace.map(({ dots }) => dots[0]?.seed ?? 0);
    expect((seeds[0] ?? 0) / (seeds.at(-1) ?? 1)).toBeCloseTo(0.3, 9);
  });

  it('gives them a fully ramped seed without beamRampInSeeds (T-59)', () => {
    const { trace } = simulateBuild({
      attacks: [
        attackOf('normal', {
          trigger: 'held',
          shotType: 'continuous',
          beam: BEAM,
          fireRate: 10,
          statusChance: 1,
          damage: { toxin: 100 },
        }),
      ],
      scenario: { duration: 0.85 },
      assumptions: { beamRampInSeeds: false },
    });
    const seeds = trace.map(({ dots }) => dots[0]?.seed ?? 0);
    expect(seeds[0]).toBeCloseTo(seeds.at(-1) ?? 0, 9);
  });
});
