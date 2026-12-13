import { describe, expect, it } from 'vitest';

import { felarxRiven, userModules } from '@/testing/userRiven';

import {
  exportOf,
  filesIn,
  loadUserFiles,
  mergedFiles,
  saveUserFiles,
  USER_KEY,
  withModule,
  withoutItem,
} from './userFiles';

const file = userModules(felarxRiven);
const itemsOf = (files: readonly { readonly text: string }[]) =>
  files.flatMap(
    ({ text }) => (JSON.parse(text) as { items: { id: string; name: string }[] }).items,
  );

describe('an export of the user’s items (ABA-351)', () => {
  it('is each file’s envelope by its path, which imports back to the same files', () => {
    const text = exportOf([file]);
    expect(Object.keys(JSON.parse(text) as object)).toEqual(['user/mods/mods.json']);
    expect(filesIn(text)).toEqual([file]);
  });

  it('says why a file isn’t one', () => {
    expect(filesIn('{')).toMatch(/^Not JSON: /);
    expect(filesIn('[]')).toBe('Not an export of items: it is no object of files');
    expect(filesIn('{"mods/serration.json":{}}')).toBe(
      "Not an export of items: mods/serration.json isn't under user/",
    );
  });
});

describe('the user’s items in the browser', () => {
  it('are kept as an export, and none where what is kept can’t be read', () => {
    const kept = new Map<string, string>();
    const storage = {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => void kept.set(key, value),
    };
    expect(loadUserFiles(storage)).toEqual([]);
    saveUserFiles(storage, [file]);
    expect(kept.get(USER_KEY)).toBe(exportOf([file]));
    expect(loadUserFiles(storage)).toEqual([file]);
    kept.set(USER_KEY, 'not JSON');
    expect(loadUserFiles(storage)).toEqual([]);
  });

  it('last the visit where the browser can’t keep them', () => {
    const full = {
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    expect(() => saveUserFiles(full, [file])).not.toThrow();
  });
});

describe('an import', () => {
  it('adds its items to the user’s, each replacing one of its id', () => {
    const other = { ...felarxRiven, id: 'user:other', name: 'Other' };
    const renamed = { ...felarxRiven, name: 'Felarx Renamed' };
    const merged = mergedFiles([userModules(felarxRiven, other)], [userModules(renamed)]);
    expect(itemsOf(merged).map(({ id, name }) => `${id} ${name}`)).toEqual([
      'user:other Other',
      'user:felarx-critatis Felarx Renamed',
    ]);
  });

  it('adds a file of another folder as it is', () => {
    const weapons = { path: 'user/weapons/weapons.json', text: '{"items":[]}' };
    expect(mergedFiles([file], [weapons])).toEqual([file, weapons]);
  });
});

describe('a riven saved or deleted (ABA-352)', () => {
  const other = { ...felarxRiven, id: 'user:other', name: 'Other' };

  it('is added to the user’s mods, or replaces the one of its id', () => {
    expect(itemsOf(withModule([], felarxRiven)).map(({ id }) => id)).toEqual([felarxRiven.id]);
    const renamed = withModule([userModules(felarxRiven, other)], { ...other, name: 'Renamed' });
    expect(itemsOf(renamed).map(({ name }) => name)).toEqual(['Felarx Critatis', 'Renamed']);
  });

  it('goes from its file, and a file left with nothing goes too', () => {
    const files = [userModules(felarxRiven, other)];
    expect(itemsOf(withoutItem(files, other.id)).map(({ id }) => id)).toEqual([felarxRiven.id]);
    expect(withoutItem(withoutItem(files, other.id), felarxRiven.id)).toEqual([]);
  });
});
