import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { simulate } from '#engine/api.ts';
import { THROUGH_BODIES } from '#importers/wiki/throughBodies.ts';

import { realLibrary as library } from './realAttack.ts';

const WEAPONS = [...library.weapons.values()].map(({ id, attacks, incarnon }) => ({
  id,
  attacks: [...attacks, ...(incarnon?.attacks ?? [])],
}));

type Attacks = (typeof WEAPONS)[number]['attacks'];

const setOffBy = (attacks: Attacks, { linkedAttacks = [] }: Attacks[number]) =>
  attacks.filter(({ id }) => linkedAttacks.includes(id));

/** Every attack that goes through all bodies, with what it sets off. */
const THROUGH = WEAPONS.flatMap(({ id, attacks }) =>
  attacks
    .filter(({ throughBodies }) => throughBodies === 'all')
    .map((attack) => ({ name: `${id} ${attack.id}`, attack, sets: setOffBy(attacks, attack) })),
);

const LISTED = THROUGH_BODIES.flatMap(({ weapon, attacks = {} }) =>
  Object.keys(attacks).map((attack) => `${weapon} ${attack}`),
);

/** Whether it explodes where it hits, which a throw's recall explosion doesn't. */
const bursts = ({ attack, sets }: (typeof THROUGH)[number]) =>
  attack.bounces === undefined && [attack, ...sets].some(({ aoe }) => aoe !== undefined);

const LANCERS = { id: 'lancer', level: 60, steelPath: false, modifiers: [] };

type Fight = { readonly weaponId: string; readonly attackId: string; readonly count?: number };

/** Seconds to kill one Lancer, or so many in a single file. */
const killing = ({ weaponId, attackId, count }: Fight) => {
  const group = {
    formation: 'single-file',
    count,
    roster: [{ id: 'lancer', count }],
    targeting: { rule: 'value' },
  };
  const fight = simulate(
    scenarioSchema.parse({
      ...scenario,
      build: { ...scenario.build, weaponId, attackId, modules: [] },
      enemy: LANCERS,
      aim: { head: 0, body: 1 },
      distance: 6,
      duration: 900,
      ...(count === undefined ? {} : { group }),
    }),
    library,
  );
  return must(fight.timeToKill, 'A kill');
};

describe('infinite body punch-through (BIBLE §18, ABA-596)', () => {
  it('is on every attack of the wiki’s list, and no other', () => {
    expect(THROUGH.map(({ name }) => name).sort()).toEqual([...LISTED].sort());
    expect(THROUGH).toHaveLength(58);
  });

  it('is on none that explodes on the first enemy it hits', () => {
    expect(THROUGH.filter(bursts).map(({ name }) => name)).toEqual([]);
  });

  it.each([
    ['arca-plasmor', 'normal'],
    ['nataruk', 'perfect-shot'],
    ['syam', 'heavy'],
    ['glaive-prime', 'charged-throw'],
  ])('lets %s clear 6 in a file in under 3 times one’s time', (weaponId, attackId) => {
    const one = killing({ weaponId, attackId });
    expect(killing({ weaponId, attackId, count: 6 })).toBeLessThan(3 * one);
  });

  it('takes the Steflos no further than its 12 m', () => {
    const steflos = must(library.weapons.get('steflos'), 'No Steflos').attacks[0];
    expect(steflos).toMatchObject({ throughBodies: 'all', range: 12 });
  });
});
