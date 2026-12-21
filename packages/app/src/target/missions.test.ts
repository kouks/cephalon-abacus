import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';
import { scenarioSchema } from '@abacus/data/schema/scenario';

import { simulateNow } from '@/engine/evaluateNow';
import { felarxFight } from '@/testing/fight';
import { library } from '@/testing/library';

import { formedIn, problemsOf } from './group';
import { MISSIONS, missionOf, withMission } from './missions';

describe.each(MISSIONS)('$name', (mission) => {
  const scenario = scenarioSchema.parse(withMission(felarxFight, mission, library));
  const group = must(formedIn(scenario), 'A group');

  it('fights a group that adds up, of enemies the library has', () => {
    expect(problemsOf(group, library)).toEqual([]);
    for (const { id } of group.roster) expect(library.enemies.has(id), id).toBe(true);
    const fought = must(
      simulateNow({ ...scenario, duration: 10 }, library).timeline.group,
      'Fought',
    );
    expect(fought.enemies).toHaveLength(group.count);
    expect(fought.enemies.some(({ targetedAt }) => targetedAt !== undefined)).toBe(true);
  });

  it('sets the level and Steel Path, and drops the modifiers', () => {
    const before = { ...felarxFight.enemy, modifiers: [{ moduleId: 'a-modifier' }] };
    const { enemy } = withMission({ ...felarxFight, enemy: before }, mission, library);
    expect(enemy).toMatchObject({ level: mission.level, steelPath: mission.steelPath });
    expect(enemy.modifiers).toEqual([]);
  });

  it('is the mission the scenario equals, until anything it filled in changes', () => {
    expect(missionOf(scenario)).toBe(mission);
    const level = { ...scenario.enemy, level: mission.level + 1 };
    expect(missionOf({ ...scenario, enemy: level })).toBeUndefined();
    expect(missionOf({ ...scenario, group: { ...group, count: group.count + 1 } })).toBeUndefined();
    const roster = group.roster.toSpliced(0, 1);
    expect(missionOf({ ...scenario, group: { ...group, roster } })).toBeUndefined();
  });
});

it('marks a Void Cascade’s Thrax Centurion as sourced, its other kinds as estimates', () => {
  const [mission] = MISSIONS;
  const sourced = must(mission, 'A mission').group.roster.filter(({ isEstimate }) => !isEstimate);
  expect(sourced.map(({ id }) => id)).toEqual(['thrax-centurion']);
});

it('brings a phase’s four Eximus to Mayhem, all its kinds as estimates', () => {
  const { group } = must(
    MISSIONS.find(({ id }) => id === 'mayhem'),
    'Mayhem',
  );
  const eximus = group.roster.filter(({ id }) => library.enemies.get(id)?.role === 'eximus');
  expect(eximus.map((kind) => 'count' in kind && kind.count)).toEqual([1, 1, 1, 1]);
  expect(group.roster.every(({ isEstimate }) => isEstimate)).toBe(true);
});
