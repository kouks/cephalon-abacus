import { describe, expect, it } from 'vitest';

import { libraryFile, module, referenceFiles } from '@/testing/fixtures';

import { formatError } from './libraryError';
import { loadLibrary } from './loadLibrary';
import type { LibraryFile } from './readItems';

const SET = {
  id: 'test-set',
  name: 'Test Set',
  source: 'https://wiki.warframe.com/w/Set_Mods',
  gameVersion: '44.1.4.1',
  pieces: 6,
  effects: [{ bucket: 'damage.base', op: 'STACKING_MULTIPLY', value: 0.05 }],
};

const errorsOf = (...files: readonly LibraryFile[]) => {
  const result = loadLibrary([...referenceFiles, ...files]);
  return result.ok ? [] : result.errors.map(formatError);
};

describe('a mod set (BIBLE §13)', () => {
  it('loads by id, with the modules that are its pieces', () => {
    const result = loadLibrary([
      ...referenceFiles,
      libraryFile('sets/a.json', SET),
      libraryFile('mods/a.json', { ...module, set: 'test-set' }),
    ]);
    expect(result.ok && result.library.sets.get('test-set')).toEqual(SET);
  });

  it('is one a piece names', () => {
    expect(errorsOf(libraryFile('mods/a.json', { ...module, set: 'nowhere' }))).toEqual([
      'mods/a.json: items[0].set: "nowhere" is not a set (sets/)',
    ]);
  });

  it('gives bonuses to buckets that exist', () => {
    const effects = [{ bucket: 'crit.nowhere', op: 'ADD', value: 0.05 }];
    expect(errorsOf(libraryFile('sets/a.json', { ...SET, effects }))).toEqual([
      'sets/a.json: items[0].effects[0].bucket: "crit.nowhere" is not a bucket (buckets.json)',
    ]);
  });
});
