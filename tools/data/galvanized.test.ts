import { describe, expect, it } from 'vitest';

import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { evaluate } from '#engine/api.ts';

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
