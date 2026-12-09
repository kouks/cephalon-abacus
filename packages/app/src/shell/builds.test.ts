import { describe, expect, it } from 'vitest';

import { COMPARE } from './buildTabs';
import {
  addBuild,
  copyBuild,
  DEFAULT_BUILDS,
  removeBuild,
  renameBuild,
  shownBuild,
} from './builds';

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
