import { describe, expect, it } from 'vitest';

import { GROUP } from '@/testing/group';
import { library } from '@/testing/library';
import { scenarioOf } from '@/testing/scenario';

import { pickedOf, picksOf, withEnemy, withPicked } from './picks';
import { factionOptions } from './target';

const base = scenarioOf({ weaponId: 'braton' });
const on = (id: string, level = 1) => ({ ...base, enemy: { ...base.enemy, id, level } });

describe('the picks', () => {
  it('are the scenario’s enemy: Clem, an enemy by its faction, or none for the dummy', () => {
    expect(picksOf(on('clem'), library)).toEqual({ kind: 'clem' });
    expect(picksOf(on('clem-armorless'), library)).toEqual({ kind: 'clem' });
    expect(picksOf(on('lancer'), library)).toEqual({
      kind: 'enemy',
      faction: 'grineer',
      enemy: 'lancer',
    });
    expect(picksOf(on('neutral-dummy'), library)).toEqual({});
    expect(picksOf({ ...on('lancer'), group: GROUP }, library)).toEqual({ kind: 'group' });
  });

  it('name an enemy once one is picked', () => {
    expect(pickedOf({ kind: 'clem' })).toBe('clem-armorless');
    expect(pickedOf({ kind: 'enemy', faction: 'grineer' })).toBeUndefined();
    expect(pickedOf({ kind: 'enemy', faction: 'grineer', enemy: 'lancer' })).toBe('lancer');
  });

  it('move to the enemy they name, but keep Clem’s armor when Clem is picked again', () => {
    const armored = on('clem', 9999);
    expect(withPicked(armored, { kind: 'clem' }, library)).toBe(armored);
    expect(withPicked(armored, { kind: 'enemy' }, library)).toBe(armored);
    const lancer = withPicked(armored, { kind: 'enemy', enemy: 'lancer' }, library);
    expect(lancer.enemy.id).toBe('lancer');
    expect(withPicked(lancer, { kind: 'clem' }, library).enemy.id).toBe('clem-armorless');
  });

  it('take a battle group off, though the enemy stays the same (ABA-593)', () => {
    const group = { ...on('lancer', 60), group: GROUP };
    const lancer = withPicked(group, { kind: 'enemy', enemy: 'lancer' }, library);
    expect(lancer).not.toHaveProperty('group');
    expect(lancer.enemy).toEqual(group.enemy);
    expect(withPicked(group, { kind: 'enemy' }, library)).toBe(group);
  });

  it('start a battle group 2 m from a melee weapon, and one enemy at 10 m again (ABA-635)', () => {
    const distance = (weaponId: string, set = {}) => {
      const draft = { ...scenarioOf({ weaponId }), distance: 10, ...set };
      const group = withPicked(draft, { kind: 'group' }, library);
      return [group.distance, withPicked(group, { kind: 'clem' }, library).distance];
    };
    expect(distance('gram-prime')).toEqual([2, 10]);
    expect(distance('braton')).toEqual([10, 10]);
    expect(distance('gram-prime', { distance: 30 })).toEqual([30, 30]);
  });

  it('leave Clem out of the factions, as it is a kind of its own', () => {
    expect(factionOptions(library).map(({ id }) => id)).not.toContain('neutral');
  });
});

describe('another enemy', () => {
  it('puts Clem at 9999, an enemy from Clem at its base level, and keeps the level otherwise', () => {
    expect(withEnemy(on('lancer', 165), 'clem', library).enemy.level).toBe(9999);
    expect(withEnemy(on('clem', 9999), 'lancer', library).enemy.level).toBe(1);
    expect(withEnemy(on('lancer', 165), 'heavy-gunner', library).enemy.level).toBe(165);
  });

  it('brings Steel Path with Clem and leaves it with Clem, as the level, and keeps it otherwise', () => {
    const steelPath = (from: string, to: string, isOn: boolean) => {
      const scenario = on(from);
      return withEnemy({ ...scenario, enemy: { ...scenario.enemy, steelPath: isOn } }, to, library)
        .enemy.steelPath;
    };
    expect(steelPath('lancer', 'clem', false)).toBe(true);
    expect(steelPath('clem', 'lancer', true)).toBe(false);
    expect(steelPath('lancer', 'heavy-gunner', true)).toBe(true);
    expect(steelPath('clem', 'clem-armorless', false)).toBe(false);
  });

  it('keeps statuses and modifiers, and drops what was the old one’s', () => {
    const modifiers = [{ moduleId: 'bold-venture' }];
    const scenario = {
      ...base,
      enemy: {
        ...base.enemy,
        id: 'clem',
        steelPath: true,
        modifiers,
        statuses: { virus: 3 },
        faction: 'grineer',
        layer: 'health' as const,
        broken: ['shield' as const],
      },
      aim: { head: 0.5, body: 0.5, weakPoint: 'head', missBy: 2 },
    };
    const { enemy, aim } = withEnemy(scenario, 'lancer', library);
    expect(enemy).toEqual({
      id: 'lancer',
      level: 1,
      steelPath: false,
      modifiers,
      statuses: { virus: 3 },
    });
    expect(aim).toEqual({ head: 0.5, body: 0.5, missBy: 2 });
  });

  it('drops the modifiers the new enemy can’t carry: an Eximus’s own on a Lancer', () => {
    const modifiers = [{ moduleId: 'entropic-eximus' }, { moduleId: 'bold-venture' }];
    const scenario = { ...base, enemy: { ...base.enemy, id: 'amalgam-heqet-eximus', modifiers } };
    expect(withEnemy(scenario, 'lancer', library).enemy.modifiers).toEqual([
      { moduleId: 'bold-venture' },
    ]);
    expect(withEnemy(scenario, 'amalgam-moa-eximus', library).enemy.modifiers).toEqual(modifiers);
  });
});
