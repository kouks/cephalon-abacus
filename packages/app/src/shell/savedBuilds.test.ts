import { describe, expect, it } from 'vitest';

import { memoryStorage } from '@/testing/storage';
import { library, weaponOf } from '@/testing/library';

import { COMPARE } from './buildTabs';
import { addBuild, DEFAULT_BUILDS, shownBuild, withShown, withSlots } from './builds';
import { comparedOf, withBaseline } from './compared';
import { BUILDS_KEY, loadBuilds, saveBuilds, startingBuilds } from './savedBuilds';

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
    const comparing = { ...two, selected: COMPARE };
    expect(loadBuilds(kept(JSON.stringify(comparing)))?.selected).toBe(COMPARE);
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

  it('keeps the builds compared and the baseline, and compares the first six of older state', () => {
    const storage = memoryStorage();
    const picked = withBaseline(two, '2');
    saveBuilds(storage, picked);
    expect(loadBuilds(storage)?.compared).toEqual({ colours: { 1: 0, 2: 1 }, baseline: '2' });
    const { compared, ...before } = picked;
    expect(compared).toBeDefined();
    const older = loadBuilds(kept(JSON.stringify(before)));
    expect(older?.compared).toBeUndefined();
    expect(older === undefined ? [] : comparedOf(older).map(({ colour }) => colour)).toEqual([
      0, 1,
    ]);
  });
});
