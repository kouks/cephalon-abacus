import { describe, expect, it } from 'vitest';

import { add, mod, when } from '@/testing/build';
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

/** Arcane Truculence's 10 Viral stacks, behind its switch (its wiki page). */
const TRUCULENCE = mod('truculence', [
  add('status.held.virus', 10, { op: 'ADD', ...when('onOverguardGained') }),
]);

/** Shots that proc nothing, so what Viral the enemy has is the build's or the scenario's. */
const PLAIN = attackOf('normal', { statusChance: 0 });

const viralOn = (scenario: object, { held = true, on = true } = {}) => {
  const { timeline } = simulateBuild({
    attacks: [PLAIN],
    modules: held ? [TRUCULENCE] : [],
    build: { conditionals: { all: on ? 'on' : 'off', overrides: [] } },
    scenario: { duration: 2, ...scenario },
  });
  const steps = timeline.statuses.find(({ status }) => status === 'virus')?.steps ?? [];
  return [...new Set(steps.map(({ value }) => value))];
};

describe('a module that keeps a status on the enemy all fight (BIBLE §8, ABA-518)', () => {
  const enemy = { id: 'neutral-dummy', level: 1, steelPath: false, modifiers: [] };

  it.each([
    ['expected value', {}],
    ['a fight', { mode: 'montecarlo', seed: 3, runs: 1, run: 0 }],
  ])('puts Truculence’s 10 Viral on it with its switch on, in %s', (_, scenario) => {
    expect(viralOn(scenario)).toEqual([10]);
  });

  it('puts none with its switch off', () => {
    expect(viralOn({}, { on: false })).toEqual([]);
  });

  it('keeps the larger of its stacks and the scenario’s', () => {
    const scenario = { enemy: { ...enemy, statuses: { virus: 4 } } };
    expect(viralOn(scenario, { held: false })).toEqual([4]);
    expect(viralOn(scenario)).toEqual([10]);
  });
});
