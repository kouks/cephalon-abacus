import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { evaluate } from '#engine/api.ts';

import { loadRealLibrary } from './loadRealLibrary.ts';

const library = loadRealLibrary();

const attackOf = (weaponId: string, attackId: string) =>
  library.weapons.get(weaponId)?.attacks.find((attack) => attack.id === attackId);

/** What a throw sets off, unmodded on a level 1 Lancer's body at this combo count. */
const setOff = (weaponId: string, shotId: string, combo: number) => {
  const build = { ...scenario.build, weaponId, attackId: 'throw', modules: [], combo };
  const enemy = { ...scenario.enemy, id: 'lancer', level: 1 };
  const met = scenarioSchema.parse({ ...scenario, build, enemy, aim: { head: 0, body: 1 } });
  const mode = evaluate(met, library).byAttack.find(({ attackId }) => attackId === 'throw');
  const found = must(
    mode?.shots.find(({ attackId }) => attackId === shotId),
    `No ${shotId}`,
  );
  return { pellets: found.shot.pellets, total: found.shot.hits[0]?.hit.total };
};

describe('melee attacks another sets off, each from its page (ABA-472)', () => {
  it('has an Orvius throw hover for 3 ticks of 75 Cold, not × the combo (Pavel)', () => {
    const at = setOff('orvius', 'hover-attack', 0);
    expect(at.pellets).toBe(3);
    expect(setOff('orvius', 'hover-attack', 40).total).toBeCloseTo(must(at.total, 'No hit'), 9);
    expect(attackOf('orvius', 'hover-attack')?.damage).toEqual({ cold: 75 });
  });

  it('has Sigma & Octantis’s shield throw set off its explosion, as a glaive’s recall', () => {
    expect(attackOf('sigma-octantis', 'shield-throw')?.linkedAttacks).toEqual([
      'shield-throw-recall-explosion',
    ]);
    expect(attackOf('sigma-octantis', 'shield-throw-recall-explosion')).toMatchObject({
      damage: { blast: 50 },
      aoe: { radius: 4 },
      flags: ['isAoE', 'canCrit', 'heavy'],
    });
  });

  it('leaves out the Vitrica’s glass, the Telos Boltace’s Stormpath and the Gunshot’s explosion', () => {
    const ids = [
      ['vitrica', 'glass-explosion'],
      ['telos-boltace', 'stormpath-slide-attack'],
      ['vinquibus-melee', 'gunshot-explosion'],
    ].map(([weaponId = '', attackId = '']) => attackOf(weaponId, attackId));
    expect(ids).toEqual([undefined, undefined, undefined]);
  });
});
