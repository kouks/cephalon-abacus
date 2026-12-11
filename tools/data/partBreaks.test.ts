import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { simulate } from '#engine/api.ts';

import { loadRealLibrary } from './loadRealLibrary.ts';

const library = loadRealLibrary();

/** The library with the Culverin's canisters as they were: one, which destroys nothing. */
const oneCanister = {
  ...library,
  enemies: new Map(
    [...library.enemies].map(([id, enemy]) => [
      id,
      {
        ...enemy,
        bodyParts: enemy.bodyParts.map(({ health, ...part }) =>
          health === undefined
            ? part
            : { ...part, health: { amount: health.amount, grows: health.grows } },
        ),
      },
    ]),
  ),
};

/** Lex at a level 30 Rogue Culverin's canisters, for 30 s. */
const fightAt = (from = library) =>
  simulate(
    scenarioSchema.parse({
      ...scenario,
      build: { ...scenario.build, weaponId: 'lex', modules: [] },
      enemy: { id: 'rogue-culverin', level: 30, steelPath: false, modifiers: [] },
      aim: { head: 1, body: 0, weakPoint: 'canisters' },
      duration: 30,
    }),
    from,
  );

describe('a Rogue Culverin’s canisters (BIBLE §11, ABA-144)', () => {
  it('are two, each with its health, broken one after the other', () => {
    const culverin = must(library.enemies.get('rogue-culverin'), 'The Culverin');
    const canisters = culverin.bodyParts.find(({ id }) => id === 'canisters');
    expect(canisters?.health).toMatchObject({ count: 2, selfDestruct: 3 });
  });

  it('destroy it 3 s after the hit that breaks the second', () => {
    const fight = fightAt();
    const broken = must(
      fight.trace.find(({ part }) => part?.health !== undefined && part.health <= 0),
      'A hit after both canisters broke',
    );
    const lastShot = Math.max(...fight.trace.filter(({ t }) => t < broken.t).map(({ t }) => t));
    expect(fight.timeToKill).toBeCloseTo(lastShot + 3, 9);
  });

  it('kill it sooner than wearing its health down does', () => {
    expect(must(fightAt().timeToKill, 'It dies')).toBeLessThan(
      fightAt(oneCanister).timeToKill ?? Infinity,
    );
  });
});
