import { describe, expect, it } from 'vitest';

import { memoryStorage } from '@/testing/storage';

import { DEFAULT_GRAPHS, DEFAULT_GROUP_GRAPHS } from './layout';
import { loadGraphs, saveGraphs, STORAGE_KEY } from './stored';

const storageWith = (text?: string) => {
  const storage = memoryStorage();
  if (text !== undefined) storage.setItem(STORAGE_KEY, text);
  return storage;
};

describe('the graphs the browser keeps', () => {
  it('come back as they were saved', () => {
    const storage = storageWith();
    const graphs = [{ id: 'armor', title: 'Armor', series: ['armor'] as const }];
    saveGraphs(storage, graphs);
    expect(loadGraphs(storage)).toEqual(graphs);
  });

  it('are kept apart for one enemy and for a battle group (ABA-600)', () => {
    const storage = storageWith();
    const graphs = [{ id: 'alive', title: 'Enemies alive', series: ['alive'] as const }];
    saveGraphs(storage, graphs, 'group');
    expect(loadGraphs(storage, 'group')).toEqual(graphs);
    expect(loadGraphs(storage)).toBe(DEFAULT_GRAPHS);
    expect(loadGraphs(storageWith(), 'group')).toBe(DEFAULT_GROUP_GRAPHS);
  });

  it('are the default where none were kept, or what was kept isn’t graphs', () => {
    for (const text of [undefined, 'not json', '{"id":1}', '[{"id":"a"}]']) {
      expect(loadGraphs(storageWith(text))).toBe(DEFAULT_GRAPHS);
    }
    expect(loadGraphs(undefined)).toBe(DEFAULT_GRAPHS);
  });

  it('leave out a series this version doesn’t draw', () => {
    const text = JSON.stringify([{ id: 'a', title: 'A', series: ['armor', 'mana'] }]);
    expect(loadGraphs(storageWith(text))).toEqual([{ id: 'a', title: 'A', series: ['armor'] }]);
  });

  it('last the visit where the browser can’t keep them', () => {
    const full = {
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    expect(() => saveGraphs(full, DEFAULT_GRAPHS)).not.toThrow();
  });
});
