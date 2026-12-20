import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { simulate } from '#engine/api.ts';

import { realLibrary as library } from './realAttack.ts';

type Fight = {
  readonly weaponId: string;
  readonly moduleId: string;
  readonly metres: number;
  readonly rank?: number;
};

/** The first explosion in a fight against two Butchers at their base level, the next this far beside the first. */
const explosionOf = ({ weaponId, moduleId, metres, rank }: Fight) => {
  const modules = [{ moduleId, ...(rank === undefined ? {} : { rank }) }];
  const placed = [0, metres].map((x) => ({ id: 'butcher', x, y: 3 }));
  const { trace } = simulate(
    scenarioSchema.parse({
      ...scenario,
      build: { ...scenario.build, weaponId, modules },
      enemy: { id: 'butcher', level: 1, steelPath: false, modifiers: [] },
      distance: 3,
      duration: 20,
      group: { placed, targeting: { rule: 'value' } },
    }),
    library,
  );
  return trace.find(({ extraOf }) => extraOf?.id === moduleId);
};

const factorOf = (fight: Fight, name: string) =>
  must(explosionOf(fight), fight.moduleId).factors.find((factor) => factor.name === name)?.value;

const HEALTH = must(library.enemies.get('butcher'), 'A Butcher').baseHealth;

describe('mods that make a killed enemy explode (their pages, ABA-640)', () => {
  it.each([
    [{ weaponId: 'sobek', moduleId: 'acid-shells', metres: 5 }, 450 + 0.45 * HEALTH],
    [{ weaponId: 'kuva-sobek', moduleId: 'acid-shells', metres: 5 }, 450 + 0.45 * HEALTH],
    [{ weaponId: 'jat-kittag', moduleId: 'vulcan-blitz', metres: 3 }, 300 + 0.6 * HEALTH],
    [{ weaponId: 'tenet-detron', moduleId: 'thermagnetic-shells', metres: 3 }, 80 + 0.4 * HEALTH],
    [{ weaponId: 'ignis', moduleId: 'combustion-beam', metres: 9 }, 600],
  ])('%o: half of it at half its radius', (fight, damage) => {
    expect(factorOf(fight, 'base')).toBeCloseTo(damage, 6);
    expect(factorOf(fight, 'radialFalloff')).toBeCloseTo(0.5, 6);
  });

  it('gives Combustion Beam 100 damage and 3 m a rank', () => {
    const beam = { weaponId: 'ignis', moduleId: 'combustion-beam', rank: 0 };
    expect(factorOf({ ...beam, metres: 2.9 }, 'base')).toBeCloseTo(100, 9);
    expect(explosionOf({ ...beam, metres: 3.1 })).toBeUndefined();
  });
});
