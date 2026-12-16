import { describe, expect, it, vi } from 'vitest';

import type { LibraryFile } from '@abacus/data/load/readItems';

import type { Engine } from '@/engine/connectEngine';
import { libraryFiles } from '@/engine/libraryFiles';
import { userLibraryOf } from '@/engine/userLibrary';
import { library as builtIn, weaponOf } from '@/testing/library';
import { felarxRiven, userModules } from '@/testing/userRiven';
import { felarxRiven as madeRiven } from '@/testing/riven';

import { addBuild, type Builds, DEFAULT_BUILDS, shownBuild, withShown, withSlots } from './builds';
import { checkedIn } from './checkedBuilds';
import { buildsWith, rivenManagerOf, withModuleMoved, withoutModule } from './rivenManager';

const SERRATION = { moduleId: 'serration', rank: 10 };
const RIVEN = { moduleId: felarxRiven.id, rank: 8 };
const toridRiven = { ...felarxRiven, id: 'user:torid-visi-ata', name: 'Torid Visi-ata' };

const loaded = (files: readonly LibraryFile[] = [userModules(felarxRiven, toridRiven)]) => {
  const reply = userLibraryOf(libraryFiles, files);
  if (reply.status !== 'loaded') throw new Error(reply.errors.join('\n'));
  return reply.library;
};

/** The bare Felarx (A) with Serration and the riven, and a Felarx labelled "crit" (B) with it too. */
const twoFelarx = (): Builds => {
  const a = withSlots(shownBuild(DEFAULT_BUILDS), { 0: SERRATION, 1: RIVEN });
  const added = addBuild({ ...DEFAULT_BUILDS, builds: [a] }, weaponOf('felarx'));
  return withShown(added, { ...withSlots(shownBuild(added), { 3: RIVEN }), label: 'crit' });
};

const managerOf = (state = twoFelarx()) => {
  const calls: string[] = [];
  const engine = {
    userFiles: vi.fn<Engine['userFiles']>((files) => {
      calls.push('userFiles');
      return Promise.resolve(userLibraryOf(libraryFiles, files));
    }),
  };
  const setState = vi.fn((next: Builds) => {
    calls.push('setState');
    return next;
  });
  return {
    engine,
    setState,
    calls,
    manager: rivenManagerOf(loaded(), engine, { state, setState }),
  };
};

const keptIds = (files: readonly LibraryFile[]) =>
  files.flatMap(({ text }) =>
    (JSON.parse(text) as { items: { id: string }[] }).items.map(({ id }) => id),
  );

describe('the riven manager (ABA-493)', () => {
  it('lists every riven of the user’s, whatever its weapon, and none of the library’s', () => {
    expect(managerOf().manager.rivens.map(({ id }) => id)).toEqual([
      'user:felarx-critatis',
      'user:torid-visi-ata',
    ]);
    expect(
      rivenManagerOf(builtIn, managerOf().engine, { state: DEFAULT_BUILDS, setState: vi.fn() })
        .rivens,
    ).toEqual([]);
  });

  it('names the builds a riven is on as their tabs do', () => {
    expect(buildsWith(twoFelarx(), felarxRiven.id)).toEqual(['A · Felarx', 'B · Felarx · crit']);
    expect(buildsWith(twoFelarx(), toridRiven.id)).toEqual([]);
  });

  it('takes a riven off every build’s slots and modules, and leaves the rest', () => {
    const [a, b] = withoutModule(twoFelarx(), felarxRiven.id).builds;
    expect(a?.slots).toEqual({ 0: SERRATION });
    expect(a?.build.modules).toEqual([SERRATION]);
    expect(b?.slots).toEqual({});
    const untouched = twoFelarx();
    expect(withoutModule(untouched, toridRiven.id).builds).toEqual(untouched.builds);
  });

  it('deletes a riven off the builds first, then from the files, so none of them lacks it', async () => {
    const { manager, engine, setState, calls } = managerOf();
    expect(await manager.onDelete(felarxRiven.id)).toEqual([]);
    expect(calls).toEqual(['setState', 'userFiles']);
    const files = engine.userFiles.mock.lastCall?.[0] ?? [];
    expect(keptIds(files)).toEqual([toridRiven.id]);
    const builds = setState.mock.lastCall?.[0];
    if (builds === undefined) throw new Error('No builds kept');
    expect(checkedIn(builds, loaded(files)).dropped).toEqual([]);
  });

  it('says why an import is refused', async () => {
    const [error] = await managerOf().manager.onImport('[]');
    expect(error).toBe('Not an export of items: it is no object of files');
  });
});

describe('editing a riven (ABA-510)', () => {
  const edited = madeRiven;

  /** A, B (archived) with the riven, and C, a Felarx with the other. */
  const threeFelarx = (): Builds => {
    const two = twoFelarx();
    const added = addBuild(two, weaponOf('felarx'));
    const c = withSlots(shownBuild(added), { 2: { moduleId: toridRiven.id, rank: 3 } });
    return { ...withShown(added, c), archived: ['2'] };
  };

  it('puts another in each slot one was in, at its rank, and keeps one where a build has both', () => {
    const one = withSlots(shownBuild(DEFAULT_BUILDS), { 1: { ...RIVEN, rank: 5 } });
    const both = withSlots(shownBuild(DEFAULT_BUILDS), {
      1: RIVEN,
      2: { moduleId: toridRiven.id, rank: 8 },
    });
    const state = { ...DEFAULT_BUILDS, builds: [one, both] };
    const [moved, merged] = withModuleMoved(state, felarxRiven.id, toridRiven.id).builds;
    expect(moved?.slots).toEqual({ 1: { moduleId: toridRiven.id, rank: 5 } });
    expect(moved?.build.modules).toEqual([{ moduleId: toridRiven.id, rank: 5 }]);
    expect(merged?.slots).toEqual({ 2: { moduleId: toridRiven.id, rank: 8 } });
  });

  /** The builds the last change kept. */
  const lastKept = (setState: { mock: { lastCall: [Builds] | undefined } }) => {
    const builds = setState.mock.lastCall?.[0];
    if (builds === undefined) throw new Error('No builds kept');
    return builds;
  };

  it('loads the edit, then moves the builds to it, then drops the old one', async () => {
    const { manager, engine, calls } = managerOf(threeFelarx());
    expect(await manager.onEdit(felarxRiven, edited)).toEqual([]);
    expect(calls).toEqual(['userFiles', 'setState', 'userFiles']);
    const [first, last] = engine.userFiles.mock.calls.map(([files]) => keptIds(files).sort());
    expect(first).toEqual([edited.id, felarxRiven.id, toridRiven.id].sort());
    expect(last).toEqual([edited.id, toridRiven.id].sort());
  });

  it('moves every build that used the riven, archived too, and no other', async () => {
    const state = threeFelarx();
    const { manager, engine, setState } = managerOf(state);
    await manager.onEdit(felarxRiven, edited);
    const builds = lastKept(setState);
    const [a, b, c] = builds.builds;
    expect(a?.slots).toEqual({ 0: SERRATION, 1: { ...RIVEN, moduleId: edited.id } });
    expect(b?.slots).toEqual({ 3: { ...RIVEN, moduleId: edited.id } });
    expect(c).toBe(state.builds[2]);
    expect(builds.archived).toEqual(['2']);
    const files = engine.userFiles.mock.lastCall?.[0] ?? [];
    expect(checkedIn(builds, loaded(files)).dropped).toEqual([]);
  });

  it('changes nothing where nothing changed: the same stats make the same id', async () => {
    const { manager, engine, setState } = managerOf();
    expect(await manager.onEdit(felarxRiven, { ...felarxRiven, gameVersion: '45.0.3' })).toEqual(
      [],
    );
    expect(engine.userFiles).not.toHaveBeenCalled();
    expect(setState).not.toHaveBeenCalled();
  });

  it('makes one of two where edited into a copy of the other, in one slot of a build with both', async () => {
    const both = withSlots(shownBuild(DEFAULT_BUILDS), {
      1: RIVEN,
      2: { moduleId: toridRiven.id, rank: 8 },
    });
    const { manager, engine, setState } = managerOf({ ...DEFAULT_BUILDS, builds: [both] });
    expect(await manager.onEdit(toridRiven, felarxRiven)).toEqual([]);
    expect(keptIds(engine.userFiles.mock.lastCall?.[0] ?? [])).toEqual([felarxRiven.id]);
    expect(lastKept(setState).builds[0]?.slots).toEqual({ 1: RIVEN });
  });

  it('changes nothing where the edit fails to load, and says why', async () => {
    const { manager, engine, setState } = managerOf();
    engine.userFiles.mockResolvedValueOnce({ status: 'invalid', errors: ['Bad riven'] });
    expect(await manager.onEdit(felarxRiven, edited)).toEqual(['Bad riven']);
    expect(engine.userFiles).toHaveBeenCalledOnce();
    expect(setState).not.toHaveBeenCalled();
  });
});
