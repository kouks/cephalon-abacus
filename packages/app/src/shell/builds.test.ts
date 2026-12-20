import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import {
  addBuild,
  buildsOn,
  duplicateBuild,
  DEFAULT_BUILDS,
  removeBuild,
  labelBuild,
  shownBuild,
  withBuffs,
  withCombat,
  withShown,
  withSlots,
  withWarframe,
} from './builds';
import { withWeapon } from './withWeapon';
import { addComparison } from './comparisons';
import { library, weaponOf } from '@/testing/library';

const named = (state: typeof DEFAULT_BUILDS) =>
  state.builds.map(({ id, name, label }) => [id, name, label].filter(Boolean).join(' '));

const braton = weaponOf('braton');

describe('the builds', () => {
  it('adds a build of a weapon and duplicates one with its label, after the others, and shows it', () => {
    const labelled = labelBuild(DEFAULT_BUILDS, '1', ' Viral ');
    const state = duplicateBuild(addBuild(labelled, braton), '1');
    expect(named(state)).toEqual(['1 Felarx Viral', '2 Braton', '3 Felarx Viral']);
    expect(state.builds[1]?.build.weaponId).toBe('braton');
    expect(state.selected).toBe('3');
    expect(shownBuild(state).build).toBe(DEFAULT_BUILDS.builds[0]?.build);
  });

  it('starts on a weapon picked first, its build alone and on screen, with the shared settings', () => {
    const state = buildsOn(braton);
    expect(named(state)).toEqual(['1 Braton']);
    expect(shownBuild(state).build.weaponId).toBe('braton');
    expect(named(addBuild(state, braton))).toEqual(['1 Braton', '2 Braton']);
    expect(state.shared).toBe(DEFAULT_BUILDS.shared);
  });

  it('clears a label left empty, and labels that build alone', () => {
    const two = labelBuild(
      labelBuild(addBuild(DEFAULT_BUILDS, braton), '1', 'Viral'),
      '2',
      'Slash',
    );
    expect(named(labelBuild(two, '1', '  '))).toEqual(['1 Felarx', '2 Braton Slash']);
  });

  it('shows the first build while a comparison is on screen', () => {
    const state = addComparison(addBuild(DEFAULT_BUILDS, braton), ['1', '2']);
    expect(shownBuild(state).id).toBe('1');
  });

  it('removes a build, showing the first if it was on screen, but never the last', () => {
    const two = addBuild(DEFAULT_BUILDS, braton);
    expect(removeBuild(two, '2')).toMatchObject({ selected: '1' });
    expect(named(removeBuild(two, '1'))).toEqual(['2 Braton']);
    expect(removeBuild({ ...two, selected: '1' }, '2').selected).toBe('1');
    expect(removeBuild(DEFAULT_BUILDS, '1')).toBe(DEFAULT_BUILDS);
  });
});

describe('a build’s weapon and mods', () => {
  const felarx = must(DEFAULT_BUILDS.builds[0], 'A default build');

  it('writes its modules in slot order, and changes the build on screen alone', () => {
    const modded = withSlots(felarx, {
      3: { moduleId: 'serration', rank: 10 },
      arcane: { moduleId: 'primary-merciless', rank: 5 },
      0: { moduleId: 'point-blank', rank: 5 },
    });
    expect(modded.build.modules.map(({ moduleId }) => moduleId)).toEqual([
      'point-blank',
      'serration',
      'primary-merciless',
    ]);
    const state = withShown(addBuild(DEFAULT_BUILDS, braton), modded);
    expect(state.builds.map(({ build }) => build.modules.length)).toEqual([3, 0]);
  });

  it('moves to another weapon, keeping the mods that fit and its label, and dropping its firing mode', () => {
    const modded = withSlots(
      { ...felarx, label: 'Viral', build: { ...felarx.build, attackId: 'incarnon' } },
      { 0: { moduleId: 'point-blank', rank: 5 }, 1: { moduleId: 'primary-merciless', rank: 5 } },
    );
    const moved = withWeapon(modded, braton, library);
    expect(moved).toMatchObject({ name: 'Braton', label: 'Viral' });
    expect(moved.build).toEqual({
      ...felarx.build,
      weaponId: 'braton',
      modules: [{ moduleId: 'primary-merciless', rank: 5 }],
    });
    expect(moved.slots).toEqual({ 1: { moduleId: 'primary-merciless', rank: 5 } });
  });

  it("writes its Warframe's modules after the weapon's, and keeps them as its mods change", () => {
    const arachne = { moduleId: 'arcane-arachne', rank: 5 };
    const framed = withWarframe(felarx, { arcane1: arachne });
    const modded = withSlots(framed, { 0: { moduleId: 'point-blank', rank: 5 } });
    expect(modded.build.modules).toEqual([{ moduleId: 'point-blank', rank: 5 }, arachne]);
    expect(withWeapon(modded, braton, library).build.modules).toEqual([arachne]);
  });

  it('writes its buffs last, and keeps them as its mods change and on another weapon', () => {
    const roar = { moduleId: 'roar', abilityStrength: 2 };
    const buffed = withBuffs(withWarframe(felarx, { aura: { moduleId: 'corrosive-projection' } }), [
      roar,
    ]);
    const modded = withSlots(buffed, { 0: { moduleId: 'point-blank', rank: 5 } });
    expect(modded.build.modules.map(({ moduleId }) => moduleId)).toEqual([
      'point-blank',
      'corrosive-projection',
      'roar',
    ]);
    expect(withWeapon(modded, braton, library).build.modules.at(-1)).toEqual(roar);
  });

  it('drops the buffs that don’t fit another weapon: Warcry is for melee alone (ABA-631)', () => {
    const roar = { moduleId: 'roar' };
    const onMelee = withWeapon(felarx, weaponOf('praedos'), library);
    const buffed = withBuffs(onMelee, [{ moduleId: 'warcry' }, roar]);
    const moved = withWeapon(buffed, weaponOf('athodai-prime'), library);
    expect(moved.buffs).toEqual([roar]);
    expect(moved.build.modules).toEqual([roar]);
  });

  it("splits a scenario's settings between the build on screen and those the builds share", () => {
    const { shared, builds } = DEFAULT_BUILDS;
    const build = { ...must(builds[0], 'A default build').build, abilityStrength: 2 };
    const state = withCombat(DEFAULT_BUILDS, { ...shared, build, duration: 60 });
    expect(state.shared).toEqual({ ...shared, duration: 60 });
    expect(shownBuild(state).build).toEqual(build);
  });
});
