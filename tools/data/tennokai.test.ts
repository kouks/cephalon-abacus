import { describe, expect, it } from 'vitest';

import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { evaluate } from '#engine/api.ts';
import { makeLoadout } from '#engine/build/loadout.ts';
import { setupOf } from '#engine/metrics/fightSetup.ts';
import { EXPECTED_ROLLER } from '#engine/resolve/roller.ts';
import { fightUntil } from '#engine/timeline/fight.ts';

import { loadRealLibrary } from './loadRealLibrary.ts';

const library = loadRealLibrary();

type Asked = {
  readonly modules: readonly { readonly moduleId: string; readonly rank?: number }[];
  readonly build?: object;
  readonly all?: 'on' | 'off';
};

/** Gram Prime at the neutral dummy's body with these mods, at max rank unless a rank is given. */
const parsed = ({ modules, build = {}, all = 'off' }: Asked) =>
  scenarioSchema.parse({
    ...scenario,
    build: {
      ...scenario.build,
      weaponId: 'gram-prime',
      modules,
      conditionals: { all, overrides: [] },
      ...build,
    },
    enemy: { id: 'neutral-dummy', level: 1, steelPath: false, modifiers: [] },
    aim: { head: 0, body: 1 },
    duration: 30,
  });

const rulesOf = (moduleId: string, rank?: number) =>
  makeLoadout(parsed({ modules: [{ moduleId, ...(rank === undefined ? {} : { rank }) }] }), library)
    .combo?.tennokai;

describe('the Tennokai mods (BIBLE §12, ABA-379)', () => {
  it('each enables it, with the rules its page gives, at max rank and at rank 0', () => {
    expect(rulesOf('mentors-legacy')).toEqual({ chance: 0.15, window: 2 });
    expect(rulesOf('dreamers-wrath')?.chance).toBeCloseTo(0.225, 12);
    expect(rulesOf('dreamers-wrath', 0)?.chance).toBeCloseTo(0.16875, 12);
    expect([rulesOf('disciplines-merit')?.every, rulesOf('disciplines-merit', 0)?.every]).toEqual([
      4, 7,
    ]);
    expect(rulesOf('opportunitys-reach')?.window).toBe(4);
    expect(rulesOf('opportunitys-reach', 0)?.window).toBeCloseTo(2.8, 12);
    for (const id of ['conditions-perfection', 'masters-edge', 'truths-flame']) {
      expect(rulesOf(id)).toEqual({ chance: 0.15, window: 2 });
    }
  });

  /** A rotation's Tennokai heavy attack against its own, at the same multiplier. */
  const ratio = (asked: Asked) => {
    const { rotation } = evaluate(parsed({ ...asked, build: { heavyAt: 3 } }), library);
    const [tennokai, own] = (rotation?.steps ?? []).filter(({ attackId }) => attackId === 'heavy');
    return (tennokai?.perShot ?? 0) / (own?.perShot ?? 1);
  };

  it('Master’s Edge’s +60% reaches Tennokai attacks alone, and Truth’s Flame’s +120% once it is on', () => {
    expect(ratio({ modules: [{ moduleId: 'masters-edge' }] })).toBeCloseTo(1.6, 9);
    const both = [{ moduleId: 'masters-edge' }, { moduleId: 'truths-flame' }];
    expect(ratio({ modules: both })).toBeCloseTo(1.6, 9);
    expect(ratio({ modules: both, all: 'on' })).toBeCloseTo(2.8, 9);
  });

  it('with Discipline’s Merit, a fight swings a Tennokai heavy attack after each 4 swings', () => {
    const asked = parsed({
      modules: [{ moduleId: 'disciplines-merit' }],
      build: { heavyOnOpportunity: true },
    });
    const loadout = makeLoadout(asked, library);
    const setup = setupOf(asked, { loadout, attackId: 'normal', roller: EXPECTED_ROLLER });
    const shots = [...new Map(fightUntil(setup, 30).hits.map((hit) => [hit.at, hit])).values()];
    const kinds = shots.map(({ built }) => (built.attack.flags?.includes('tennokai') ? 'T' : 's'));
    expect(kinds.join('').slice(0, 15)).toBe('ssssTssssTssssT');
  });
});
