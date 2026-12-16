import { describe, expect, it } from 'vitest';

import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { evaluate } from '#engine/api.ts';

import { loadRealLibrary } from './loadRealLibrary.ts';

const library = loadRealLibrary();

/** The stances a weapon of this stance class is offered. */
const stancesFor = (stanceClass: string | undefined) =>
  [...library.stances.values()]
    .filter((stance) => stance.class === stanceClass)
    .map((stance) => stance.id)
    .join();

/** A combo's first swing, unmodded, on a level 1 Lancer's body: what its page shows for each hit. */
const firstSwing = (weaponId: string, stance: { readonly id: string; readonly combo: string }) => {
  const build = { ...scenario.build, weaponId, modules: [], stance };
  const enemy = { ...scenario.enemy, id: 'lancer', level: 1 };
  const met = scenarioSchema.parse({ ...scenario, build, enemy, aim: { head: 0, body: 1 } });
  const [swing] = evaluate(met, library).stance?.swings ?? [];
  return (swing?.hits ?? []).map(({ attack, multiplier }) => [
    attack.attackId,
    attack.composition.moddedBase.base * multiplier,
  ]);
};

describe('an exalted weapon’s own stance (ABA-447)', () => {
  it('is the only one it takes, and an exalted weapon without one takes none', () => {
    const exalted = [...library.weapons.values()].filter((weapon) =>
      weapon.class.includes('exalted-weapon'),
    );
    const takes = Object.fromEntries(
      exalted.flatMap(({ id, melee }) => {
        const own = stancesFor(melee?.stanceClass);
        return own === '' ? [] : [[id, own]];
      }),
    );
    expect(takes).toEqual({
      'desert-wind': 'serene-storm',
      'desert-wind-prime': 'serene-storm',
      'exalted-blade': 'exalted-blade',
      'exalted-prime-blade': 'exalted-blade',
      'exalted-umbra-blade': 'exalted-blade',
      'iron-staff': 'primal-fury',
      'iron-staff-prime': 'primal-fury',
      'shadow-claws': 'ravenous-wraith',
      'shadow-claws-prime': 'ravenous-wraith',
      'valkyr-prime-talons': 'hysteria',
      'valkyr-talons': 'hysteria',
    });
  });

  it.each([
    ['valkyr-talons', 'hysteria', 'block', [['normal', 750]]],
    ['iron-staff', 'primal-fury', 'neutral', [['normal', 300]]],
    ['shadow-claws', 'ravenous-wraith', 'neutral', [['normal', 750]]],
    // "Wind waves have the same base damage as the melee attacks that release them" (its page).
    [
      'desert-wind',
      'serene-storm',
      'block',
      [
        ['normal', 250],
        ['normal', 250],
      ],
    ],
  ])('%s with %s, %s: its first swing shows %j', (...[weaponId, id, combo, shown]) => {
    expect(firstSwing(weaponId, { id, combo })).toEqual(shown);
  });
});
