import { describe, expect, it } from 'vitest';

import { GROUP } from '@/testing/group';
import { memoryStorage } from '@/testing/storage';
import { library, weaponOf } from '@/testing/library';

import { archiveTab } from './archive';
import { COMPARE } from './buildTabs';
import { addBuild, DEFAULT_BUILDS, shownBuild, withShown, withSlots } from './builds';
import { addComparison, comparisonsOf, withShownBaseline } from './comparisons';
import { BUILDS_KEY, loadBuilds, saveBuilds, startingBuilds } from './savedBuilds';
import { targetOf } from './targets';

const braton = weaponOf('braton');

/** Two builds, a mod and a Warframe arcane on the second, which is on screen. */
const two = (() => {
  const added = addBuild(DEFAULT_BUILDS, braton);
  const shown = withSlots(
    { ...shownBuild(added), label: 'Viral', warframe: { arcane1: { moduleId: 'arcane-avenger' } } },
    { 3: { moduleId: 'serration', rank: 10 } },
  );
  return withShown(added, shown);
})();

const kept = (text: string) => {
  const storage = memoryStorage();
  storage.setItem(BUILDS_KEY, text);
  return storage;
};

describe('the builds the browser keeps', () => {
  it('comes back as it was kept', () => {
    const storage = memoryStorage();
    saveBuilds(storage, two);
    expect(loadBuilds(storage)).toEqual(two);
    expect(library.weapons.has(two.builds[1]?.build.weaponId ?? '')).toBe(true);
  });

  it('keeps each tab’s own target, a build’s and a comparison’s (ABA-585)', () => {
    const storage = memoryStorage();
    const { enemy } = DEFAULT_BUILDS.shared;
    const own = {
      ...targetOf(DEFAULT_BUILDS.shared),
      enemy: { ...enemy, level: 50 },
      group: GROUP,
    };
    const compared = addComparison(withShown(two, { ...shownBuild(two), target: own }), ['1', '2']);
    const state = {
      ...compared,
      comparisons: comparisonsOf(compared).map((each) => ({ ...each, target: own })),
    };
    saveBuilds(storage, state);
    expect(loadBuilds(storage)).toEqual(state);
  });

  it('opens a build kept with Magnetize’s retired switch set, and every build beside it (ABA-656)', () => {
    const { build, ...shown } = shownBuild(two);
    const overrides = [
      { sourceId: 'magnetize', trigger: 'whileOutsideField', state: 'on' } as const,
    ];
    const switched = {
      ...shown,
      build: { ...build, conditionals: { ...build.conditionals, overrides } },
    };
    const storage = memoryStorage();
    saveBuilds(storage, withShown(two, switched));
    expect(loadBuilds(storage)?.builds).toHaveLength(2);
  });

  it('keeps how many of a build’s melee hits land on the head, a share alone (ABA-661)', () => {
    const with60 = withShown(two, { ...shownBuild(two), headshots: 0.6 });
    const storage = memoryStorage();
    saveBuilds(storage, with60);
    expect(loadBuilds(storage)).toEqual(with60);
    expect(loadBuilds(kept(JSON.stringify(with60).replace('0.6', '1.6')))).toBeUndefined();
  });

  it('keeps a Kuva weapon’s Valence bonus', () => {
    const storage = memoryStorage();
    const added = addBuild(DEFAULT_BUILDS, weaponOf('kuva-hek'));
    const shown = shownBuild(added);
    const progenitor = { element: 'cold', pct: 0.42 } as const;
    saveBuilds(storage, withShown(added, { ...shown, build: { ...shown.build, progenitor } }));
    expect(loadBuilds(storage)?.builds[1]?.build.progenitor).toEqual(progenitor);
  });

  it.each([
    ['nothing', undefined],
    ['what isn’t JSON', kept('{')],
    ['builds of another shape', kept(JSON.stringify({ ...two, builds: [{ id: '1' }] }))],
    ['no builds', kept(JSON.stringify({ ...two, builds: [] }))],
  ])('is none from %s', (_, storage) => {
    expect(loadBuilds(storage)).toBeUndefined();
  });

  it('shows a build it has, and numbers a new one after them all', () => {
    const odd = { ...two, selected: '9', nextId: 1 };
    expect(loadBuilds(kept(JSON.stringify(odd)))).toMatchObject({ selected: '1', nextId: 3 });
  });

  it('starts on a bare Felarx, on what it kept, and on a weapon picked after what it kept', () => {
    expect(startingBuilds(undefined, memoryStorage())).toBe(DEFAULT_BUILDS);
    const storage = memoryStorage();
    saveBuilds(storage, two);
    expect(startingBuilds(undefined, storage)).toEqual(two);
    const picked = startingBuilds({ id: 'laetum', name: 'Laetum' }, storage);
    expect(picked.builds.map(({ name }) => name)).toEqual(['Felarx', 'Braton', 'Laetum']);
    expect(shownBuild(picked).build.weaponId).toBe('laetum');
  });

  it('lasts the visit where the browser won’t keep it', () => {
    const full = {
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    expect(() => saveBuilds(full, two)).not.toThrow();
  });

  it('keeps the comparisons, on screen, and numbers a new one after them all (ABA-486)', () => {
    const storage = memoryStorage();
    const picked = withShownBaseline(addComparison(two, ['1', '2']), '2');
    saveBuilds(storage, picked);
    expect(loadBuilds(storage)).toEqual(picked);
    expect(loadBuilds(kept(JSON.stringify({ ...picked, nextId: 1 })))?.nextId).toBe(4);
  });

  it('opens state kept before ABA-486 with its one Compare as a comparison', () => {
    const compared = { colours: { 1: 0, 2: 1 }, baseline: '2' };
    const onCompare = { ...two, selected: COMPARE, compared };
    expect(loadBuilds(kept(JSON.stringify(onCompare)))).toEqual({
      ...two,
      selected: 'c3',
      nextId: 4,
      comparisons: [{ id: 'c3', compared }],
    });
    const elsewhere = loadBuilds(kept(JSON.stringify({ ...two, compared })));
    expect(elsewhere).toMatchObject({ selected: '2', comparisons: [{ id: 'c3', compared }] });
    const firstSix = loadBuilds(kept(JSON.stringify({ ...two, selected: COMPARE })));
    expect(firstSix?.comparisons).toEqual([{ id: 'c3', compared: { colours: { 1: 0, 2: 1 } } }]);
    const alone = loadBuilds(kept(JSON.stringify({ ...DEFAULT_BUILDS, selected: COMPARE })));
    expect(alone).toEqual(DEFAULT_BUILDS);
  });

  it('keeps what is archived after the others, of tabs it has, a build left shown (ABA-490)', () => {
    const archived = archiveTab(addComparison(two, ['1', '2']), '1');
    const storage = memoryStorage();
    saveBuilds(storage, archived);
    expect(loadBuilds(storage)).toEqual(archived);
    const stale = { ...two, archived: ['1', '9'] };
    expect(loadBuilds(kept(JSON.stringify(stale)))).toMatchObject({
      builds: [{ id: '2' }, { id: '1' }],
      archived: ['1'],
    });
    const every = loadBuilds(kept(JSON.stringify({ ...two, archived: ['1', '2'] })));
    expect(every).toMatchObject({ builds: [{ id: '1' }, { id: '2' }], archived: ['2'] });
    expect(loadBuilds(kept(JSON.stringify({ ...two, archived: [] })))).toEqual(two);
  });

  it('opens on the first build shown where an archived one was on screen (ABA-501)', () => {
    const onArchived = { ...archiveTab(two, '1'), selected: '1' };
    expect(loadBuilds(kept(JSON.stringify(onArchived)))?.selected).toBe('2');
  });
});
