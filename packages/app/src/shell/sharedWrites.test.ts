import { expect, it, vi } from 'vitest';

import { must } from '@abacus/data/assert';
import type { Scenario } from '@abacus/data/schema/scenario';

import { GROUP } from '@/testing/group';
import { library, weaponOf } from '@/testing/library';
import { scenarioOf as testScenarioOf } from '@/testing/scenario';

import { addBuild, type Builds, DEFAULT_BUILDS, shownBuild } from './builds';
import { addComparison, comparisonsOf } from './comparisons';
import {
  scenarioOf,
  settingsOf,
  sharedWritesOf,
  shownSettingsOf,
  withChanged,
  withTargetOf,
} from './sharedWrites';
import { withWeapon } from './withWeapon';

const shared = { ...DEFAULT_BUILDS.shared, aim: { head: 0.5, body: 0.5, missBy: 2 } };
const buildOf = (weaponId: string, build: Partial<Scenario['build']> = {}) => ({
  build: testScenarioOf({ weaponId, ...build }).build,
});

it('lands a melee build’s hits on the head 15% of the time, wherever the guns aim (ABA-383)', () => {
  expect(scenarioOf(shared, buildOf('gram-prime'), library).aim).toEqual({
    head: 0.15,
    body: 0.85,
  });
  expect(scenarioOf(shared, buildOf('soma-prime'), library).aim).toEqual(shared.aim);
});

it('lands them there as often as the build says, a gun’s as the target says (ABA-661)', () => {
  const aimOf = (weaponId: string) =>
    scenarioOf(shared, { ...buildOf(weaponId), headshots: 0.6 }, library).aim;
  expect(aimOf('gram-prime')).toEqual({ head: 0.6, body: 0.4 });
  expect(aimOf('soma-prime')).toEqual(shared.aim);
});

it('fights a melee build from beside its target, however far off the guns are (ABA-620)', () => {
  const far = { ...shared, distance: 30 };
  expect(scenarioOf(far, buildOf('gram-prime'), library).distance).toBe(1);
  expect(scenarioOf(far, buildOf('soma-prime'), library).distance).toBe(30);
});

it('swings the class’s own combos where nothing is in the stance slot', () => {
  const bare = scenarioOf(shared, buildOf('gram-prime'), library).build;
  expect(bare.stance).toEqual({ id: 'stanceless-heavy-blade', combo: 'neutral' });
  const named = buildOf('gram-prime', { stance: { id: 'cleaving-whirlwind', combo: 'block' } });
  expect(scenarioOf(shared, named, library).build.stance).toEqual(named.build.stance);
});

it('keeps the guns’ aim when a melee build’s target or conditionals change', () => {
  const state: Builds = { ...DEFAULT_BUILDS, shared };
  const setState = vi.fn<(next: Builds) => void>();
  const melee = scenarioOf(shared, buildOf('gram-prime'), library);
  const writes = sharedWritesOf(state, setState, weaponOf('gram-prime'));
  writes.handleTarget({ ...melee, distance: 30 });
  const target = setState.mock.lastCall?.[0].builds[0]?.target;
  expect(target).toMatchObject({ aim: shared.aim, distance: 30 });
  writes.handleCombat({ ...melee, killRate: 2 });
  expect(setState.mock.lastCall?.[0].shared).toMatchObject({ aim: shared.aim, killRate: 2 });
  expect(setState.mock.lastCall?.[0].builds[0]?.target?.aim).toEqual(shared.aim);
});

/** A Felarx, and a Braton on screen. */
const two = addBuild(DEFAULT_BUILDS, weaponOf('braton'));

/** The state the screen's Change target leaves, from this state. */
const targeted = (state: Builds, change: Partial<Scenario>) => {
  const setState = vi.fn<(next: Builds) => void>();
  const scenario = scenarioOf(DEFAULT_BUILDS.shared, shownBuild(state), library);
  sharedWritesOf(state, setState, weaponOf('braton')).handleTarget({ ...scenario, ...change });
  return must(setState.mock.lastCall?.[0], 'a write');
};

const LANCER = { id: 'lancer', level: 50, steelPath: false, modifiers: [] };

it('changes the target of the build on screen alone, the others’ as they were (ABA-585)', () => {
  const next = targeted(two, { enemy: LANCER, distance: 30 });
  const { aim } = DEFAULT_BUILDS.shared;
  expect(shownBuild(next).target).toEqual({ enemy: LANCER, aim, distance: 30 });
  expect(next.builds[0]).toBe(two.builds[0]);
  expect(next.shared).toBe(two.shared);
  expect(settingsOf(next.shared, shownBuild(next).target)).toMatchObject({
    enemy: LANCER,
    duration: 20,
  });
});

it('writes Effort’s aim and distance to the build on screen alone, its combat to every tab', () => {
  const setState = vi.fn<(next: Builds) => void>();
  const scenario = scenarioOf(DEFAULT_BUILDS.shared, shownBuild(two), library);
  const writes = sharedWritesOf(two, setState, weaponOf('braton'));
  writes.handleCombat({ ...scenario, distance: 40, killRate: 2 });
  const next = must(setState.mock.lastCall?.[0], 'a write');
  expect(shownBuild(next).target?.distance).toBe(40);
  expect(next.builds[0]).toBe(two.builds[0]);
  expect(next.shared).toEqual({ ...two.shared, killRate: 2 });
});

it('changes the target of the comparison on screen alone, the builds’ as they were (ABA-585)', () => {
  const comparing = addComparison(two, ['1', '2']);
  const next = targeted(comparing, { enemy: LANCER });
  expect(comparisonsOf(next)[0]?.target?.enemy).toEqual(LANCER);
  expect(next.builds).toBe(comparing.builds);
  expect(next.shared).toBe(comparing.shared);
});

it('starts a new tab with the target of the tab on screen, if it has its own (ABA-585)', () => {
  const lancer = targeted(two, { enemy: LANCER });
  const added = withTargetOf(lancer, addBuild(lancer, weaponOf('soma-prime')), library);
  expect(shownBuild(added).target?.enemy).toEqual(LANCER);
  const compared = withTargetOf(lancer, addComparison(lancer, ['1', '2']), library);
  expect(comparisonsOf(compared)[0]?.target?.enemy).toEqual(LANCER);
  const bare = withTargetOf(two, addBuild(two, weaponOf('kohm')), library);
  expect(bare.builds[2]).not.toHaveProperty('target');
});

it('moves a battle group as near as the new tab’s weapon fights it (ABA-635)', () => {
  const distanceOf = (state: Builds) => shownSettingsOf(state).distance;
  const add = (state: Builds, weaponId: string) =>
    withTargetOf(state, addBuild(state, weaponOf(weaponId)), library);
  const gun = targeted(two, { enemy: LANCER, group: GROUP });
  const melee = add(gun, 'gram-prime');
  expect([distanceOf(gun), distanceOf(melee), distanceOf(add(melee, 'kohm'))]).toEqual([10, 2, 10]);
  expect(distanceOf(add(targeted(two, { group: GROUP, distance: 30 }), 'gram-prime'))).toBe(30);
  // A gun set to a melee weapon's distance keeps it on another gun, and one enemy stays at 10 m.
  expect(distanceOf(add(targeted(two, { group: GROUP, distance: 2 }), 'kohm'))).toBe(2);
  expect(distanceOf(add(targeted(two, { enemy: LANCER }), 'gram-prime'))).toBe(10);
  // Compared, they fight as near as the first one's weapon does: a gun, then a melee weapon.
  const both = add(melee, 'praedos');
  const compare = (ids: string[]) => withTargetOf(both, addComparison(both, ids), library);
  expect([distanceOf(compare(['1', '3'])), distanceOf(compare(['3', '4']))]).toEqual([10, 2]);
});

it('moves a battle group as a build’s weapon changes, a linked one’s in the shared target too', () => {
  const on = (state: Builds, weaponId: string) => {
    const next = withWeapon(shownBuild(state), weaponOf(weaponId), library);
    return withChanged(state, next, library);
  };
  const distanceOf = (state: Builds) => shownSettingsOf(state).distance;
  const linked = { ...two, shared: { ...two.shared, group: GROUP } };
  for (const gun of [targeted(two, { group: GROUP }), linked]) {
    const melee = on(gun, 'gram-prime');
    expect([distanceOf(melee), distanceOf(on(melee, 'kohm'))]).toEqual([2, 10]);
  }
  expect(distanceOf(on(targeted(two, { group: GROUP, distance: 30 }), 'gram-prime'))).toBe(30);
  expect(shownBuild(on(two, 'gram-prime'))).not.toHaveProperty('target');
});

it('fights a battle group in its own tab alone, until one enemy is picked (ABA-593)', () => {
  const next = targeted(two, { enemy: LANCER, group: GROUP });
  expect(shownSettingsOf(next).group).toEqual(GROUP);
  expect(next.builds[0]).not.toHaveProperty('target');
  // Opened from a link, where the shared settings hold it.
  const opened = { ...two, shared: { ...two.shared, group: GROUP } };
  expect(shownSettingsOf(opened).group).toEqual(GROUP);
  expect(shownSettingsOf(targeted(opened, { enemy: LANCER }))).not.toHaveProperty('group');
});

it('makes a tab’s settings once, of the shared ones and its target, and the shared ones without', () => {
  const target = { enemy: LANCER, aim: shared.aim, distance: 5 };
  expect(settingsOf(shared, target)).toBe(settingsOf(shared, target));
  expect(settingsOf(shared, target)).toEqual({ ...shared, ...target });
  expect(settingsOf(shared, undefined)).toBe(shared);
});
