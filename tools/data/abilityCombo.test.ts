import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { evaluate, simulate } from '#engine/api.ts';

import { loadRealLibrary } from './loadRealLibrary.ts';

const library = loadRealLibrary();

const CASTS = ['landslide-fists', 'shadow-clones', 'shattered-lash', 'whipclaw'].flatMap((id) => [
  id,
  `${id}-prime`,
]);

type Asked = {
  readonly weaponId: string;
  readonly combo?: number;
  readonly modules?: readonly string[];
  /** How many Lancers around one point it hits. Absent: the dummy alone. */
  readonly group?: number;
};

const scenarioOf = ({ weaponId, combo = 0, modules = [], group }: Asked) =>
  scenarioSchema.parse({
    ...scenario,
    build: {
      ...scenario.build,
      ...{ weaponId, attackId: 'normal', combo },
      modules: modules.map((moduleId) => ({ moduleId })),
      conditionals: { all: 'off', overrides: [] },
    },
    enemy: { id: 'neutral-dummy', level: 1, steelPath: false, modifiers: [] },
    aim: { head: 0, body: 1 },
    distance: 1,
    duration: 14,
    ...(group === undefined
      ? {}
      : {
          group: {
            formation: 'packs',
            count: group,
            roster: [{ id: 'neutral-dummy', count: group }],
            targeting: { rule: 'value' },
          },
        }),
  });

/** The combo multiplier each cast of a fight hits at. */
const multipliers = (asked: Asked) => {
  const seen = new Map<number, number>();
  for (const { t, factors } of simulate(scenarioOf(asked), library).trace) {
    const combo = factors.find(({ name }) => name === 'combo')?.value;
    if (combo !== undefined) seen.set(t, combo);
  }
  return [...seen.values()];
};

describe('the abilities with a combo counter (their pages, ABA-539)', () => {
  it.each(CASTS)('%s has its casts alone, with no heavy or slide attack', (weaponId) => {
    const { attacks } = must(library.weapons.get(weaponId), weaponId);
    expect(attacks.length).toBeGreaterThan(0);
    for (const { flags = [], comboPoints } of attacks) {
      expect(flags).toContain('abilityCombo');
      expect(comboPoints).toBe(20);
    }
  });

  it.each(CASTS)('%s deals × the combo multiplier, 12x at the most', (weaponId) => {
    const perShot = (combo: number) =>
      must(evaluate(scenarioOf({ weaponId, combo }), library).byAttack[0], 'A cast').perShot;
    expect(perShot(100) / perShot(0)).toBeCloseTo(6, 9);
    expect(perShot(400) / perShot(0)).toBeCloseTo(12, 9);
  });

  it('climb one multiplier a cast to 12x in a fight, and never spend it', () => {
    expect(multipliers({ weaponId: 'landslide-fists' })).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 12, 12,
    ]);
  });

  it('add a cast’s 20 once, however many enemies it hits', () => {
    expect(multipliers({ weaponId: 'landslide-fists', group: 3 })).toEqual(
      multipliers({ weaponId: 'landslide-fists' }),
    );
  });

  it('start from the initial combo of their mods', () => {
    const casts = multipliers({ weaponId: 'landslide-fists', modules: ['corrupt-charge'] });
    expect(casts.slice(0, 3)).toEqual([2, 3, 4]);
  });
});
