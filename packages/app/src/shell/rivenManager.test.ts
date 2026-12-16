import { describe, expect, it, vi } from 'vitest';

import type { LibraryFile } from '@abacus/data/load/readItems';

import type { Engine } from '@/engine/connectEngine';
import { libraryFiles } from '@/engine/libraryFiles';
import { userLibraryOf } from '@/engine/userLibrary';
import { library as builtIn, weaponOf } from '@/testing/library';
import { felarxRiven, userModules } from '@/testing/userRiven';

import { addBuild, type Builds, DEFAULT_BUILDS, shownBuild, withShown, withSlots } from './builds';
import { checkedIn } from './checkedBuilds';
import { buildsWith, rivenManagerOf, withoutModule } from './rivenManager';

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
