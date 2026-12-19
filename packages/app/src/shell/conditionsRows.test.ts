import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';
import type { Scenario } from '@abacus/data/schema/scenario';

import { GROUP } from '@/testing/group';
import { library } from '@/testing/library';
import { switchesOf } from '@/testing/switches';

import { type Build, DEFAULT_BUILDS, withBuffs } from './builds';
import { buffsRowsOf, conditionalsRowsOf, warframeRowsOf } from './conditionsRows';

const felarx = must(DEFAULT_BUILDS.builds[0], 'A default build');

const scenarioOf = (
  settings: Partial<Build['build']> = {},
  shared: Partial<typeof DEFAULT_BUILDS.shared> = {},
): Scenario => ({ ...DEFAULT_BUILDS.shared, ...shared, build: { ...felarx.build, ...settings } });

it('names the aura and the arcanes in slot order, each with its slot', () => {
  const warframe = {
    arcane2: { moduleId: 'arcane-avenger' },
    aura: { moduleId: 'corrosive-projection' },
  };
  expect(warframeRowsOf(warframe, library)).toEqual([
    { name: 'Corrosive Projection', detail: 'aura' },
    { name: 'Arcane Avenger', detail: 'arcane' },
  ]);
  expect(warframeRowsOf({}, library)).toEqual([]);
});

describe('conditionalsRowsOf', () => {
  const switches = switchesOf({
    weaponId: 'felarx',
    moduleIds: ['galvanized-savvy', 'primary-overcharge'],
  });

  it('gives each its trigger, and On, Off or the stacks it starts with', () => {
    const on = conditionalsRowsOf({ switches }, scenarioOf());
    expect(on).toContainEqual({ name: 'Galvanized Savvy', detail: 'on kill', state: '2 of 2' });
    expect(on).toContainEqual({
      name: 'Primary Overcharge',
      detail: 'while your energy is 90% or more',
      state: 'On',
    });
    const off = scenarioOf({ conditionals: { all: 'off', overrides: [] } });
    const rows = conditionalsRowsOf({ switches }, off);
    expect(rows).toContainEqual({ name: 'Galvanized Savvy', detail: 'on kill', state: '0 of 2' });
    expect(rows.find(({ name }) => name === 'Primary Overcharge')?.state).toBe('Off');
  });

  it('adds reloading by holstering, the kills elsewhere and the casts', () => {
    const holster = { name: 'Felarx', trigger: 'use holster to reload', stacks: 1 };
    const rates = scenarioOf({}, { killRate: 0.5, castRate: 0.2 });
    expect(conditionalsRowsOf({ switches: [], holster }, rates)).toEqual([
      { name: 'Felarx', detail: 'use holster to reload', state: 'On' },
      { name: 'Kills elsewhere', state: '0.5 /s' },
      { name: 'Casts', state: '0.2 /s' },
    ]);
    const group = { ...rates, group: GROUP };
    expect(conditionalsRowsOf({ switches: [] }, group).map(({ name }) => name)).toEqual(['Casts']);
  });
});

it('gives a buff that scales the strength it is cast at, the player’s unless set apart', () => {
  const buffs = withBuffs({ ...felarx, build: { ...felarx.build, abilityStrength: 1.45 } }, [
    { moduleId: 'roar' },
    { moduleId: 'eclipse', abilityStrength: 2 },
  ]);
  expect(buffsRowsOf(buffs, library)).toEqual([
    { name: 'Roar', state: '145% strength' },
    { name: 'Eclipse (Solar)', state: '200% strength' },
  ]);
});
