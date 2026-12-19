import { describe, expect, it } from 'vitest';

import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { simulate } from '#engine/api.ts';

import { realLibrary as library } from './realAttack.ts';

const MODS = [
  ...['serration', 'split-chamber', 'heavy-caliber', 'point-strike', 'vital-sense'],
  ...['hellfire', 'infected-clip'],
];

/**
 * A Supra Vandal with damage, multishot, crit and elemental mods, on the body of level 100 Grineer: its
 * magazine outlasts both, so no reload falls between them.
 */
const fightOf = (change: object) =>
  simulate(
    scenarioSchema.parse({
      ...scenario,
      build: {
        ...scenario.build,
        weaponId: 'supra-vandal',
        modules: MODS.map((moduleId) => ({ moduleId })),
      },
      aim: { head: 0, body: 1 },
      duration: 60,
      ...change,
    }),
    library,
  );

const at100 = (id: string) => ({ id, level: 100, steelPath: false, modifiers: [] });

const alone = (id: string) => fightOf({ enemy: at100(id) }).timeToKill ?? 0;

describe('a group of a Lancer and a Heavy Gunner (BIBLE §18)', () => {
  it('clears in the sum of their fights and one retarget, too far apart for Gas to reach', () => {
    const group = {
      placed: [
        { id: 'lancer', x: 0, y: 10 },
        { id: 'heavy-gunner', x: 7, y: 10 },
      ],
      targeting: { rule: 'value' },
    };
    const { timeToKill, timeline } = fightOf({ enemy: at100('lancer'), group });
    expect(timeline.events.filter(({ kind }) => kind === 'reload')).toEqual([]);
    expect(timeToKill).toBeCloseTo(alone('lancer') + alone('heavy-gunner') + 0.5, 6);
  });
});
