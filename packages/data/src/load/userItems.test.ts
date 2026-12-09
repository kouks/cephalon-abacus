import { describe, expect, it } from 'vitest';

import { envelopeSchema } from '@/schema/envelope';
import { libraryFile, module, referenceFiles, weapon } from '@/testing/fixtures';

import { formatError } from './libraryError';
import { loadLibrary } from './loadLibrary';
import type { LibraryFile } from './readItems';
import { cloneAsUser, userFilesOf } from './userItems';

const loaded = (...files: readonly LibraryFile[]) => loadLibrary([...referenceFiles, ...files]);

const load = (...files: readonly LibraryFile[]) => {
  const result = loaded(...files);
  if (!result.ok) throw new Error(result.errors.map(formatError).join('\n'));
  return result.library;
};

const errorsOf = (...files: readonly LibraryFile[]) => {
  const result = loaded(...files);
  return result.ok ? [] : result.errors.map(formatError);
};

const riven = { ...module, id: 'user:my-riven', kind: 'riven' };
const shipped = [libraryFile('weapons/a.json', weapon), libraryFile('mods/a.json', module)];

describe("a user's items", () => {
  it('load from user/ beside the library', () => {
    const library = load(
      ...shipped,
      libraryFile('user/mods/rivens.json', riven),
      libraryFile('user/weapons/mine.json', cloneAsUser(weapon)),
    );
    expect([...library.modules.keys()]).toEqual(['test-mod', 'user:my-riven']);
    expect([...library.weapons.keys()]).toEqual(['test-rifle', 'user:test-rifle']);
  });

  it('need a user: id under user/', () => {
    expect(errorsOf(libraryFile('user/mods/rivens.json', module))).toEqual([
      'user/mods/rivens.json: items[0].id: A user\'s item needs a "user:" id, e.g. "user:test-mod"',
    ]);
  });

  it('are the only ones with user: ids', () => {
    expect(errorsOf(libraryFile('mods/a.json', riven))).toEqual([
      'mods/a.json: items[0].id: Only a user\'s items, under user/, have "user:" ids',
    ]);
  });

  it("can't be reference files", () => {
    const [stray] = errorsOf(libraryFile('user/buckets.json'));
    expect(stray).toMatch(/^user\/buckets\.json: No schema for this file/);
  });

  it('refuse an id that is neither', () => {
    const [error] = errorsOf(libraryFile('user/mods/rivens.json', { ...riven, id: 'User:x' }));
    expect(error).toMatch(/items\[0\]\.id: Expected a lower-kebab id/);
  });
});

describe('cloneAsUser', () => {
  it('copies an item under a user: id', () => {
    expect(cloneAsUser(weapon)).toEqual({ ...weapon, id: 'user:test-rifle' });
  });

  it("leaves a user's item as it is", () => {
    expect(cloneAsUser(riven)).toBe(riven);
  });
});

describe('userFilesOf', () => {
  const library = load(
    ...shipped,
    libraryFile('user/mods/rivens.json', riven),
    libraryFile('user/weapons/mine.json', cloneAsUser(weapon)),
  );

  it("exports a user's items alone, a file a folder", () => {
    const files = userFilesOf(library);
    expect(files.map(({ path }) => path)).toEqual([
      'user/weapons/weapons.json',
      'user/mods/mods.json',
    ]);
    const items = files.map(({ text }) => envelopeSchema.parse(JSON.parse(text)).items);
    expect(items).toEqual([[cloneAsUser(weapon)], [riven]]);
  });

  it('gives back the library once loaded again', () => {
    expect(load(...shipped, ...userFilesOf(library))).toEqual(library);
  });

  it('exports nothing from a library without them', () => {
    expect(userFilesOf(load(...shipped))).toEqual([]);
  });
});
