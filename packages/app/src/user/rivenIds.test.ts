import { describe, expect, it } from 'vitest';

import { rivenIdOf } from '@abacus/data/riven/rivenId';
import type { Module } from '@abacus/data/schema/module';

import { memoryStorage } from '@/testing/storage';
import { felarxRiven, userModules } from '@/testing/userRiven';

import { keepRivenIds, withRivenIds } from './rivenIds';
import { itemsIn, loadUserFiles, saveUserFiles, USER_KEY } from './userFiles';

/** The Felarx riven kept before ABA-509, by its name; and another, by the id its stats make. */
const NEW_ID = rivenIdOf(felarxRiven);
const braton: Module = {
  ...felarxRiven,
  name: 'Braton Visi',
  description: ['+90% Critical Chance'],
  compat: { slots: ['primary'], classes: ['rifle'] },
};
const hashed = { ...braton, id: rivenIdOf(braton) };
const ENEMY = { id: 'user:my-clem' };
const idsIn = (files: Parameters<typeof itemsIn>[0]) =>
  itemsIn(files).map((item) => (item as { id: string }).id);

describe('rivens under the ids their stats make (ABA-509)', () => {
  it('renames one kept by its name, and leaves the rest', () => {
    const { files, renamed } = withRivenIds([userModules(felarxRiven, hashed, ENEMY)]);
    expect(idsIn(files)).toEqual([NEW_ID, hashed.id, ENEMY.id]);
    expect(renamed).toEqual(new Map([[felarxRiven.id, NEW_ID]]));
  });

  it('leaves files that need nothing as they are', () => {
    const files = [userModules(hashed)];
    expect(withRivenIds(files)).toEqual({ files, renamed: new Map() });
  });

  it('makes one of two rivens kept apart that are alike', () => {
    const twin = { ...felarxRiven, id: 'user:felarx-critatis-2', name: 'Felarx Prime Critatis' };
    const { files, renamed } = withRivenIds([userModules(felarxRiven, twin)]);
    expect(idsIn(files)).toEqual([NEW_ID]);
    expect(renamed.get(twin.id)).toBe(NEW_ID);
  });

  it('renames them in the browser, and the builds kept that name them', () => {
    const storage = memoryStorage();
    saveUserFiles(storage, [userModules(felarxRiven)]);
    const builds = JSON.stringify({ slots: { 3: { moduleId: felarxRiven.id } }, label: 'felarx' });
    storage.setItem('builds', builds);
    keepRivenIds(storage, ['builds', 'absent']);
    expect(idsIn(loadUserFiles(storage))).toEqual([NEW_ID]);
    expect(storage.getItem('builds')).toBe(builds.replace(felarxRiven.id, NEW_ID));
    expect(storage.getItem('absent')).toBeNull();
  });

  it('writes nothing where every riven has its id already', () => {
    const storage = memoryStorage();
    saveUserFiles(storage, [userModules(hashed)]);
    const before = storage.getItem(USER_KEY);
    storage.setItem('builds', '{"x":1}');
    keepRivenIds(storage, ['builds']);
    expect([storage.getItem(USER_KEY), storage.getItem('builds')]).toEqual([before, '{"x":1}']);
  });
});
