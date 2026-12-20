import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { simulate } from '#engine/api.ts';
import { WIDTHS } from '#importers/wiki/widths.ts';

import { realLibrary as library } from './realAttack.ts';

const attacksOf = (id: string) => {
  const { attacks, incarnon } = must(library.weapons.get(id), `No ${id}`);
  return [...attacks, ...(incarnon?.attacks ?? [])];
};

type Attacks = ReturnType<typeof attacksOf>;

/** Whether an attack explodes where it hits, or sets off one that does. */
const bursts = (attacks: Attacks, { aoe, linkedAttacks = [] }: Attacks[number]) =>
  aoe !== undefined ||
  attacks.some((each) => linkedAttacks.includes(each.id) && each.aoe !== undefined);

const WIDE = [...library.weapons.keys()].flatMap((id) =>
  attacksOf(id)
    .filter(({ width }) => width !== undefined)
    .map((attack) => ({ name: `${id} ${attack.id}`, isBurst: bursts(attacksOf(id), attack) })),
);

const LISTED = WIDTHS.flatMap(({ weapon, attacks = {} }) =>
  Object.keys(attacks).map((attack) => `${weapon} ${attack}`),
);

const LANCERS = { id: 'lancer', level: 60, steelPath: false, modifiers: [] };

/** Seconds for an Arca Plasmor to kill one Lancer, or so many in packs. */
const killing = (count?: number) => {
  const packs = {
    formation: 'packs',
    count,
    roster: [{ id: 'lancer', count }],
    targeting: { rule: 'value' },
  };
  const fight = simulate(
    scenarioSchema.parse({
      ...scenario,
      build: { ...scenario.build, weaponId: 'arca-plasmor', attackId: 'normal', modules: [] },
      enemy: LANCERS,
      aim: { head: 0, body: 1 },
      distance: 8,
      duration: 900,
      ...(count === undefined ? {} : { group: packs }),
    }),
    library,
  );
  return must(fight.timeToKill, 'A kill');
};

describe('how wide shots are (BIBLE §18, ABA-597)', () => {
  it('is on every attack of the list, and no other', () => {
    expect(WIDE.map(({ name }) => name).sort()).toEqual([...LISTED].sort());
    expect(WIDE).toHaveLength(39);
  });

  it('is on none that bursts on the first enemy it hits', () => {
    expect(WIDE.filter(({ isBurst }) => isBurst)).toEqual([]);
  });

  it.each([
    ['arca-plasmor', 'normal', 3],
    ['tenet-arca-plasmor', 'normal', 4.4],
    ['syam', 'heavy', 8],
    ['exalted-umbra-blade', 'wave', 3],
    ['nataruk', 'perfect-shot', 2],
  ])('is as its page has it, or the estimate: %s %s, %s m', (weapon, id, width) => {
    expect(attacksOf(weapon).find((attack) => attack.id === id)).toMatchObject({ width });
  });

  it('lets an Arca Plasmor clear packs in under two thirds of the time one by one', () => {
    expect(killing(12)).toBeLessThan(8 * killing());
  });
});
