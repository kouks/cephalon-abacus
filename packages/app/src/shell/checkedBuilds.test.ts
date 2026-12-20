import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';
import type { Formed } from '@abacus/data/schema/group';

import { GROUP } from '@/testing/group';
import { library, weaponOf } from '@/testing/library';

import { addBuild, type Builds, DEFAULT_BUILDS, shownBuild, withShown, withSlots } from './builds';
import { checkedIn } from './checkedBuilds';
import { targetOf } from './targets';
import { withWeapon } from './withWeapon';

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
    // Each id once, however many places lacked it.
    expect(dropped).toEqual(['primed-nothing']);
  });

  it('lose the switches of what came off, and keep the rest (ABA-631)', () => {
    const on = (sourceId: string) => ({
      sourceId,
      trigger: 'onKill' as const,
      state: 'off' as const,
    });
    const braton = shownBuild(addBuild(DEFAULT_BUILDS, weaponOf('braton')));
    const buffs = [{ moduleId: 'roar' }];
    const merciless = withSlots(
      { ...braton, buffs },
      { arcane: { moduleId: 'primary-merciless' } },
    );
    const overrides = ['braton', 'primary-merciless', 'fatal-affliction', 'roar'].map(on);
    const evolutions = ['fatal-affliction'];
    const conditionals = { all: 'on' as const, overrides };
    const set = { ...merciless, build: { ...merciless.build, evolutions, conditionals } };
    const left = (build: typeof braton) => {
      const { state, dropped } = checkedIn(
        withShown(DEFAULT_BUILDS, { ...build, id: '1' }),
        library,
      );
      expect(dropped).toEqual([]);
      return shownBuild(state).build.conditionals.overrides.map(({ sourceId }) => sourceId);
    };
    expect(left(set)).toEqual(['braton', 'primary-merciless', 'fatal-affliction', 'roar']);
    expect(left(withSlots(set, {}))).toEqual(['braton', 'fatal-affliction', 'roar']);
    expect(left(withWeapon(set, weaponOf('athodai-prime'), library))).toEqual(['roar']);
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

  it('lose a battle group with an enemy it lacks, and fight the enemy under it (ABA-593)', () => {
    const { shared } = DEFAULT_BUILDS;
    const fighting = (roster: Formed['roster']) => {
      const target = { ...targetOf(shared), group: { ...GROUP, roster } };
      return withShown(DEFAULT_BUILDS, { ...shownBuild(DEFAULT_BUILDS), target });
    };
    const whole = fighting(GROUP.roster);
    expect(checkedIn(whole, library).state).toBe(whole);
    const { state, dropped } = checkedIn(
      fighting([...GROUP.roster, { id: 'gone', share: 1 }]),
      library,
    );
    expect(shownBuild(state).target).toEqual(targetOf(shared));
    expect(dropped).toEqual(['gone']);
  });

  it('fight the default enemy where a tab’s own is gone, a build’s or a comparison’s (ABA-585)', () => {
    const { enemy } = DEFAULT_BUILDS.shared;
    const target = { ...targetOf(DEFAULT_BUILDS.shared), enemy: { ...enemy, id: 'gone' } };
    const lancer = { ...target, enemy: { ...enemy, id: 'lancer' } };
    const added = addBuild(DEFAULT_BUILDS, weaponOf('braton'));
    const state = {
      ...added,
      comparisons: [{ id: 'c3', compared: { colours: { 1: 0, 2: 1 } }, target }],
      builds: [
        { ...must(added.builds[0], 'Felarx'), target: lancer },
        { ...shownBuild(added), target },
      ],
    };
    const { state: checked, dropped } = checkedIn(state, library);
    expect(checked.builds.map((build) => build.target?.enemy.id)).toEqual([
      'lancer',
      'clem-armorless',
    ]);
    expect(checked.comparisons?.[0]?.target?.enemy).toEqual(DEFAULT_BUILDS.shared.enemy);
    expect(dropped).toEqual(['gone']);
  });
});
