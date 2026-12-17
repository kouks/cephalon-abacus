import { describe, expect, it } from 'vitest';

import { add, mod } from '@/testing/build';
import { attackOf, measureBuild, simulateBuild } from '@/testing/metrics';

/** Puncture alone, so every hit procs Weakened. */
const PUNCTURE = attackOf('normal', { damage: { puncture: 100 }, statusChance: 1 });

/** Bore's +1 most Weakened (its wiki page). */
const BORE = mod('bore', [add('status.most.weakened', 1, { op: 'ADD' })]);

const mostWeakened = (scenario: object, modules: readonly { readonly id: string }[]) => {
  const { timeline } = simulateBuild({
    attacks: [PUNCTURE],
    modules,
    scenario: { duration: 2, ...scenario },
  });
  const steps = timeline.statuses.find(({ status }) => status === 'weakened')?.steps ?? [];
  return Math.max(...steps.map(({ value }) => value));
};

const above = (modules: readonly { readonly id: string }[]) => {
  const enemy = { id: 'neutral-dummy', level: 1, steelPath: false, modifiers: [] };
  const scenario = { enemy: { ...enemy, statuses: { weakened: 6 } } };
  const { warnings } = measureBuild({ attacks: [PUNCTURE], modules, scenario });
  return warnings.filter(({ code }) => code === 'statusAboveMost');
};

describe('a module that raises a status’s most (BIBLE §8, ABA-492)', () => {
  it.each([
    ['expected value', {}],
    ['a fight', { mode: 'montecarlo', seed: 3, runs: 1, run: 0 }],
  ])('takes Weakened to 6 stacks, not 5, in %s', (_, scenario) => {
    expect(mostWeakened(scenario, [])).toBeCloseTo(5, 9);
    expect(mostWeakened(scenario, [BORE])).toBeCloseTo(6, 9);
  });

  it('lets the scenario put 6 on the enemy', () => {
    expect(above([])).toEqual([
      { code: 'statusAboveMost', status: 'weakened', stacks: 6, most: 5 },
    ]);
    expect(above([BORE])).toEqual([]);
  });
});
