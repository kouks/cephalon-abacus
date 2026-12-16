import { describe, expect, it } from 'vitest';

import { library, weaponOf } from '@/testing/library';

import { addBuild, type Builds, DEFAULT_BUILDS, shownBuild, withShown, withSlots } from './builds';
import { checkedIn } from './checkedBuilds';

const SERRATION = { moduleId: 'serration', rank: 10 };
const GONE = { moduleId: 'primed-nothing' };

/** A Braton build on screen with these in its slots, its Warframe's first arcane and its buffs. */
const bratonWith = (state: Builds, gone: typeof GONE) => {
  const added = addBuild(state, weaponOf('braton'));
  const build = {
    ...shownBuild(added),
    warframe: { arcane1: gone },
    pieces: [{ moduleId: 'vigilante-vigor' }, gone],
    buffs: [{ moduleId: 'roar' }, gone],
  };
  return withShown(added, withSlots(build, { 0: SERRATION, 1: gone }));
};

describe('builds checked against the library', () => {
  it('are the same builds where it lacks nothing, or there is none yet', () => {
    const state = bratonWith(DEFAULT_BUILDS, SERRATION);
    expect(checkedIn(state, library).state).toBe(state);
    expect(checkedIn(state, library).dropped).toEqual([]);
    const unknown = bratonWith(DEFAULT_BUILDS, GONE);
    expect(checkedIn(unknown, undefined).state).toBe(unknown);
  });

  it('lose the modules it lacks, from the slots, the Warframe, its pieces and the buffs, and say which', () => {
    const { state, dropped } = checkedIn(bratonWith(DEFAULT_BUILDS, GONE), library);
    const braton = shownBuild(state);
    const vigor = { moduleId: 'vigilante-vigor' };
    expect(braton.slots).toEqual({ 0: SERRATION });
    expect(braton.warframe).toEqual({});
    expect(braton.pieces).toEqual([vigor]);
    expect(braton.buffs).toEqual([{ moduleId: 'roar' }]);
    expect(braton.build.modules).toEqual([SERRATION, vigor, { moduleId: 'roar' }]);
    expect(dropped).toEqual([
      'primed-nothing',
      'primed-nothing',
      'primed-nothing',
      'primed-nothing',
    ]);
  });

  it('lose a build on a weapon it lacks, and show the first where that one was on screen', () => {
    const gone = {
      ...shownBuild(DEFAULT_BUILDS),
      id: '2',
      build: { ...shownBuild(DEFAULT_BUILDS).build, weaponId: 'gone' },
    };
    const state = {
      ...DEFAULT_BUILDS,
      builds: [...DEFAULT_BUILDS.builds, gone],
      selected: '2',
      nextId: 3,
    };
    const checked = checkedIn(state, library);
    expect(checked.state.builds.map(({ id }) => id)).toEqual(['1']);
    expect(checked.state.selected).toBe('1');
    expect(checked.dropped).toEqual(['gone']);
  });

  it('never put what is archived on screen, and keep a build shown (ABA-501)', () => {
    const state = bratonWith(DEFAULT_BUILDS, GONE);
    const onArchived = { ...state, archived: ['1'], selected: '1' };
    expect(checkedIn(onArchived, library).state).toMatchObject({ archived: ['1'], selected: '2' });
    const gone = {
      ...shownBuild(state),
      build: { ...shownBuild(state).build, weaponId: 'gone' },
    };
    const rest = { ...state, builds: [...DEFAULT_BUILDS.builds, gone], archived: ['1'] };
    const left = checkedIn({ ...rest, selected: '2' }, library).state;
    expect(left).toMatchObject({ archived: [], selected: '1' });
  });

  it('start on a bare Felarx where every build’s weapon is gone', () => {
    const gone = {
      ...shownBuild(DEFAULT_BUILDS),
      build: { ...shownBuild(DEFAULT_BUILDS).build, weaponId: 'gone' },
    };
    const { state } = checkedIn({ ...DEFAULT_BUILDS, builds: [gone] }, library);
    expect(state.builds).toEqual(DEFAULT_BUILDS.builds);
  });

  it('fight the default enemy where theirs is gone', () => {
    const enemy = { ...DEFAULT_BUILDS.shared.enemy, id: 'gone' };
    const { state, dropped } = checkedIn(
      { ...DEFAULT_BUILDS, shared: { ...DEFAULT_BUILDS.shared, enemy } },
      library,
    );
    expect(state.shared.enemy).toEqual(DEFAULT_BUILDS.shared.enemy);
    expect(dropped).toEqual(['gone']);
  });
});
