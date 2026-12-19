import { describe, expect, it } from 'vitest';

import type { Formed } from '@abacus/data/schema/group';
import { scenarioSchema } from '@abacus/data/schema/scenario';

import { GROUP } from '@/testing/group';
import { library } from '@/testing/library';
import { scenarioOf } from '@/testing/scenario';

import { kindCounts, problemsOf, withGroup, withStartingGroup } from './group';

const base = scenarioOf({ weaponId: 'braton' });
const on = (id: string, change: object = {}) => ({
  ...base,
  enemy: { ...base.enemy, id, level: 60, ...change },
});

const problems = (change: Partial<Formed>) => problemsOf({ ...GROUP, ...change }, library);

describe('a scenario against a battle group', () => {
  it('starts with one that can fight, at level 165 coming from Clem and else at the enemy’s', () => {
    const fromClem = withStartingGroup(on('clem-armorless', { steelPath: true }), library);
    expect(fromClem.enemy).toMatchObject({ level: 165, steelPath: false });
    expect(scenarioSchema.safeParse(fromClem).success).toBe(true);
    const fromLancer = withStartingGroup(on('lancer', { steelPath: true }), library);
    expect(fromLancer.enemy).toMatchObject({ level: 60, steelPath: true });
    expect(withStartingGroup(fromLancer, library)).toBe(fromLancer);
  });

  it('has its first kind as the enemy, with what they all share and nothing of one enemy’s own', () => {
    const before = {
      ...on('lancer', { faction: 'corpus', broken: ['shield'], statuses: { virus: 4 } }),
      aim: { head: 0.5, body: 0.5, weakPoint: 'backpack' },
    };
    const { enemy, aim } = withGroup(before, GROUP, library);
    expect(enemy).toEqual({
      id: 'heavy-gunner-eximus',
      level: 60,
      steelPath: false,
      modifiers: [],
      statuses: { virus: 4 },
    });
    expect(aim).toEqual({ head: 0.5, body: 0.5 });
  });

  it('keeps only the modifiers every kind can carry', () => {
    const modifiers = [{ moduleId: 'entropic-eximus' }, { moduleId: 'bold-venture' }];
    const before = on('heavy-gunner-eximus', { modifiers });
    const eximus = { ...GROUP, roster: [{ id: 'heavy-gunner-eximus', share: 1 }] };
    expect(withGroup(before, eximus, library).enemy.modifiers).toEqual(modifiers);
    expect(withGroup(before, GROUP, library).enemy.modifiers).toEqual([modifiers[1]]);
  });
});

describe('what stops a group from fighting', () => {
  const eximus = { id: 'heavy-gunner-eximus', count: 2 };

  it('is nothing where it adds up, as three thirds typed to a tenth of a percent do', () => {
    expect(problems({})).toEqual([]);
    const thirds = ['lancer', 'bombard', 'butcher'].map((id) => ({ id, share: 0.333 }));
    expect(problems({ roster: thirds })).toEqual([]);
  });

  it('is shares that don’t add up, and one that comes to no enemies', () => {
    const roster = [eximus, { id: 'bombard', share: 0.6 }, { id: 'lancer', share: 0.01 }];
    expect(problems({ roster })).toEqual([
      'Shares add up to 61%, not 100%',
      'Lancer’s 1% comes to no enemies',
    ]);
    // What is missing from 100% goes to no one, so the counts show it: 0.6 of 16, not of 0.61.
    expect([...kindCounts({ ...GROUP, roster }).values()]).toEqual([2, 10, 0]);
  });

  it('is counts that pass the group, or fall short of it with no share to fill the rest', () => {
    const lancers = (count: number) => [eximus, { id: 'lancer', count }];
    expect(problems({ roster: lancers(18) })).toEqual(['Counts take 20 of 18 enemies']);
    expect(problems({ roster: lancers(12) })).toEqual(['Counts come to 14 of 18 enemies']);
    expect(problems({ roster: lancers(16) })).toEqual([]);
    const shared = [...lancers(18), { id: 'bombard', share: 1 }];
    expect(problems({ roster: shared })).toEqual(['Counts take 20 of 18 enemies']);
  });

  it('is an empty roster', () => {
    expect(problems({ roster: [] })).toEqual(['The group has no enemies']);
  });
});
