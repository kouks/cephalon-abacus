import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { COMPARE } from './buildTabs';
import {
  addBuild,
  copyBuild,
  DEFAULT_BUILDS,
  removeBuild,
  renameBuild,
  shownBuild,
  withShown,
  withSlots,
  withWeapon,
} from './builds';
import { library, weaponOf } from '@/testing/library';

const named = (state: typeof DEFAULT_BUILDS) => state.builds.map(({ id, name }) => `${id} ${name}`);

describe('the builds', () => {
  it('adds and copies a build after the others, with an id of its own, and shows it', () => {
    const renamed = renameBuild(DEFAULT_BUILDS, '1', 'Mine');
    const state = copyBuild(addBuild(renamed), '1');
    expect(named(state)).toEqual(['1 Mine', '2 Felarx', '3 Mine']);
    expect(state.selected).toBe('3');
    expect(shownBuild(state).build).toBe(DEFAULT_BUILDS.builds[0]?.build);
  });

  it('shows the first build while Compare is on screen', () => {
    const state = { ...addBuild(DEFAULT_BUILDS), selected: COMPARE };
    expect(shownBuild(state).id).toBe('1');
  });

  it('removes a build, showing the first if it was on screen, but never the last', () => {
    const two = addBuild(DEFAULT_BUILDS);
    expect(removeBuild(two, '2')).toMatchObject({ selected: '1' });
    expect(named(removeBuild(two, '1'))).toEqual(['2 Felarx']);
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
    const state = withShown(addBuild(DEFAULT_BUILDS), modded);
    expect(state.builds.map(({ build }) => build.modules.length)).toEqual([3, 0]);
  });

  it('keeps the mods that fit another weapon, and drops its firing mode', () => {
    const modded = withSlots(
      { ...felarx, build: { ...felarx.build, attackId: 'incarnon' } },
      { 0: { moduleId: 'point-blank', rank: 5 }, 1: { moduleId: 'primary-merciless', rank: 5 } },
    );
    const braton = withWeapon(modded, weaponOf('braton'), library);
    expect(braton.build).toEqual({
      ...felarx.build,
      weaponId: 'braton',
      modules: [{ moduleId: 'primary-merciless', rank: 5 }],
    });
    expect(braton.slots).toEqual({ 1: { moduleId: 'primary-merciless', rank: 5 } });
  });
});
