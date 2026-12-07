import { describe, expect, it } from 'vitest';

import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { evaluate, simulate } from '#engine/api.ts';

import { loadRealLibrary } from './loadRealLibrary.ts';

const library = loadRealLibrary();

/** The base factor of a Paris shot with Galvanized Aptitude at its most, on one status type. */
const baseOf = (attackId: string) => {
  const build = {
    ...scenario.build,
    weaponId: 'paris',
    attackId,
    modules: [{ moduleId: 'galvanized-aptitude' }],
    conditionals: { all: 'on', overrides: [] },
  };
  const enemy = { id: 'corrupted-lancer', level: 1, steelPath: false, modifiers: [] };
  const met = scenarioSchema.parse({
    ...scenario,
    build,
    enemy: { ...enemy, statuses: { knockback: 1 } },
  });
  return evaluate(met, library).trace[0]?.factors.find(({ name }) => name === 'base')?.value;
};

describe('Galvanized Aptitude on the Paris (the wiki’s Condition Overload (Mechanic) page)', () => {
  it('adds 80% of the base to the uncharged shot: 160 × 1.8', () => {
    expect(baseOf('uncharged')).toBeCloseTo(288, 9);
  });

  it('adds it on the uncharged base to the charged shot: 320 × (1 + 0.5 × 0.8)', () => {
    expect(baseOf('charged')).toBeCloseTo(448, 9);
  });
});

describe('the Kuva Nukor’s Microwave (T-76, ABA-116)', () => {
  /** The Kuva Nukor's first two hits on a level 200 Runner with Galvanized Shot's 3 stacks. */
  const firstTwo = () => {
    const modules = [{ moduleId: 'galvanized-shot' }];
    const conditionals = { all: 'on', overrides: [] };
    const build = { ...scenario.build, weaponId: 'kuva-nukor', modules, conditionals };
    const enemy = { id: 'runner', level: 200, steelPath: false, modifiers: [] };
    const fight = { ...scenario, build, enemy, aim: { head: 0, body: 1 }, duration: 1 };
    return simulate(scenarioSchema.parse(fight), library).trace.slice(0, 2);
  };

  it('comes with every hit, and counts as a status type for the hits after it', () => {
    const [first, second] = firstTwo();
    expect(first?.procs).toContainEqual({ status: 'microwave', count: 1 });
    expect(second?.procs).toContainEqual({ status: 'microwave', count: 1 });
    expect(first?.statusTypes).toBe(0);
    expect(second?.statusTypes).toBeGreaterThanOrEqual(1);
  });
});

describe('status types Pavel read through Condition Overload and Galvanized Shot (T-72, T-76)', () => {
  const RUNNER = { id: 'runner', level: 200, steelPath: false, modifiers: [] };

  /** A white hit's total on a level 200 Runner with these statuses on it. */
  const whiteOn = (build: object, statuses: Readonly<Record<string, number>>) => {
    const enemy = { ...RUNNER, statuses };
    const met = scenarioSchema.parse({
      ...scenario,
      build: { ...scenario.build, ...build },
      enemy,
    });
    const hit = evaluate(met, library).byAttack[0]?.shots[0]?.shot.hits[0]?.hit;
    return hit?.tiers.find(({ tier }) => tier === 0)?.total ?? Number.NaN;
  };

  const gram = { weaponId: 'gram-prime', modules: [{ moduleId: 'condition-overload' }] };
  const SHOWN = { confusion: 1, disrupt: 1, microwave: 1 };

  it('Gram Prime: 2,683 ÷ 1,491 is Lifted or Microwave, 5,067 ÷ 1,491 Radiation, Magnetic and Microwave', () => {
    const none = whiteOn(gram, {});
    expect(whiteOn(gram, { lifted: 1 }) / none).toBeCloseTo(2683 / 1491, 2);
    expect(whiteOn(gram, { microwave: 1 }) / none).toBeCloseTo(2683 / 1491, 2);
    expect(whiteOn(gram, SHOWN) / none).toBeCloseTo(5067 / 1491, 2);
  });

  it('Kuva Nukor: 155 with Galvanized Shot’s 3 stacks against 34 without, on the same three', () => {
    const shot = { weaponId: 'kuva-nukor', modules: [{ moduleId: 'galvanized-shot' }] };
    const at = (all: 'on' | 'off') =>
      whiteOn({ ...shot, conditionals: { all, overrides: [] } }, SHOWN);
    const ratio = at('on') / at('off');
    expect(ratio).toBeCloseTo(1 + 3 * 1.2, 9);
    expect(ratio).toBeGreaterThan(154.5 / 34.5);
    expect(ratio).toBeLessThan(155.5 / 33.5);
  });
});
