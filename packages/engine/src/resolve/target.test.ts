import { describe, expect, it } from 'vitest';

import { enemy, libraryFile, referenceFiles } from '@abacus/data/testing/fixtures';
import { must } from '@abacus/data/assert';
import { loadLibrary } from '@abacus/data/load/loadLibrary';

import { aimAt, findTarget } from './target';

const CHARGER = {
  ...enemy,
  id: 'test-charger',
  bodyParts: [
    { id: 'body', multiplier: 0.5 },
    { id: 'head', multiplier: 1, countsAs: ['head', 'weakPoint'] },
    { id: 'maw', multiplier: 10, countsAs: ['weakPoint'], headcrit: 4 },
    { id: 'tank', multiplier: 1.5, countsAs: ['weakPoint'], promotes: true },
  ],
};

/** A Charger's weak point is its mouth, which counts as a head. */
const MOUTHED = {
  ...enemy,
  id: 'test-mouthed',
  bodyParts: [
    { id: 'body', multiplier: 1 },
    { id: 'mouth', multiplier: 1, countsAs: ['head', 'weakPoint'], headcrit: 2 },
  ],
};

const result = loadLibrary([
  ...referenceFiles,
  libraryFile('enemies/a.json', enemy, CHARGER, MOUTHED),
]);
if (!result.ok) throw new Error('The fixtures are valid');
const { library } = result;

describe('a target', () => {
  it('can be the neutral dummy, which the library doesn’t have', () => {
    const dummy = findTarget('neutral-dummy', library);
    expect(dummy.faction).toBeUndefined();
    expect([...dummy.parts]).toEqual([
      ['body', { id: 'body', multiplier: 1, bodyParts: [] }],
      ['head', { id: 'head', multiplier: 3, bodyParts: ['head', 'weakPoint'], headcrit: 2 }],
    ]);
  });

  it('can be an enemy of the library, with its faction', () => {
    const { name, faction } = findTarget('test-enemy', library);
    expect([name, faction?.factionModGroup]).toEqual(['test-enemy', 'grineer']);
  });

  it('can count as another faction, which has to exist', () => {
    const corpus = { ...must(library.factions.get('grineer'), 'Grineer'), id: 'corpus' };
    const factions = new Map([...library.factions, ['corpus', corpus]]);
    const { faction } = findTarget('test-enemy', { ...library, factions }, 'corpus');
    expect(faction).toBe(corpus);
    expect(() => findTarget('test-enemy', library, 'corpus')).toThrow('No faction "corpus"');
  });

  it('has the parts of its preset, and no others', () => {
    const { parts } = findTarget('test-charger', library);
    expect([...parts]).toEqual([
      ['body', { id: 'body', multiplier: 0.5, bodyParts: [] }],
      ['head', { id: 'head', multiplier: 1, bodyParts: ['head', 'weakPoint'] }],
      ['maw', { id: 'maw', multiplier: 10, bodyParts: ['weakPoint'], headcrit: 4 }],
      [
        'tank',
        { id: 'tank', multiplier: 1.5, bodyParts: ['weakPoint'], raises: [{ chance: 1, from: 0 }] },
      ],
    ]);
  });

  it('has to exist', () => {
    expect(() => findTarget('nobody', library)).toThrow('No enemy "nobody"');
  });

  it('aims the head share at the head, or else at what counts as one, where no part is named', () => {
    const aim = { head: 0.6, body: 0.4 };
    const mouthed = findTarget('test-mouthed', library);
    expect(aimAt(aim, mouthed).map(({ part }) => part.id)).toEqual(['mouth', 'body']);
    expect(aimAt({ ...aim, weakPoint: 'body' }, mouthed)[0]?.part.id).toBe('body');
    expect(aimAt(aim, findTarget('test-charger', library))[0]?.part.id).toBe('head');
  });
});
