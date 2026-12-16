import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { evaluate } from '#engine/api.ts';

import { loadRealLibrary } from './loadRealLibrary.ts';

const library = loadRealLibrary();

const attackOf = (weaponId: string, attackId: string) =>
  library.weapons.get(weaponId)?.attacks.find((attack) => attack.id === attackId);

/** A heavy attack's hit of this attack, unmodded, without crits, at this combo count. */
const white = (weaponId: string, shotId: string, combo: number) => {
  const build = { ...scenario.build, weaponId, attackId: 'heavy', modules: [], combo };
  const enemy = { ...scenario.enemy, id: 'charger', level: 100 };
  const met = scenarioSchema.parse({ ...scenario, build, enemy, aim: { head: 0, body: 1 } });
  const mode = evaluate(met, library).byAttack.find(({ attackId }) => attackId === 'heavy');
  const { hit } = must(
    mode?.shots.find(({ attackId }) => attackId === shotId)?.shot.hits[0],
    `No ${shotId} hit`,
  );
  return hit.total / (1 + hit.crit.chance.value * (hit.crit.multiplier.value - 1));
};

describe('a heavy attack that throws or shoots (their pages, Pavel, ABA-471)', () => {
  it.each([
    ['quassus', 'heavy', 12, 190],
    ['quassus-prime', 'second-heavy', 9, 380],
    ['arum-spinosa', 'heavy', 18, 175],
    ['syam', 'second-heavy', 1, 1500],
    ['corufell', 'heavy', 2, 600],
    ['edun', 'polearm-explosion', 1, 400],
    ['argo-vel', 'heavy', 1, 600],
  ])('%s’s %s is %d of %d', (...row) => {
    const [weaponId, attackId, pellets, damage] = row;
    const attack = must(attackOf(weaponId, attackId), `No ${attackId}`);
    const total = Object.values(attack.damage).reduce((sum, each) => sum + each, 0);
    expect([attack.multishot, total]).toEqual([pellets, damage]);
  });

  it('is × the combo, its explosion too, but Argo & Vel’s glaive and its AoE', () => {
    expect(white('quassus', 'heavy', 20) / white('quassus', 'heavy', 0)).toBeCloseTo(2, 9);
    expect(
      white('edun', 'polearm-explosion', 20) / white('edun', 'polearm-explosion', 0),
    ).toBeCloseTo(2, 9);
    expect(white('argo-vel', 'heavy', 40)).toBeCloseTo(white('argo-vel', 'heavy', 0), 9);
    const aoe = 'heavy-attack-glaive-aoe';
    expect(white('argo-vel', aoe, 40)).toBeCloseTo(white('argo-vel', aoe, 0), 9);
  });

  it('is every heavy attack where the weapon throws one thing (Corufell, Edun, Argo & Vel)', () => {
    const seconds = ['corufell', 'edun', 'argo-vel'].map((id) => attackOf(id, 'second-heavy'));
    expect(seconds).toEqual([undefined, undefined, undefined]);
  });

  it('leaves Diwata none, and the attacks that wait for ABA-479 the class’s swing', () => {
    const heavies = must(library.weapons.get('diwata'), 'No Diwata').attacks.filter(({ flags }) =>
      flags?.includes('heavy'),
    );
    expect(heavies).toEqual([]);
    const waiting = ['tenet-agendus', 'tenet-grigori', 'caustacyst'];
    expect(waiting.map((id) => attackOf(id, 'heavy')?.shotType)).toEqual([
      'hitscan',
      'hitscan',
      'hitscan',
    ]);
  });
});
