import { describe, expect, it } from 'vitest';

import { must } from '@/assert';
import { libraryFile, referenceFiles, stance } from '@/testing/fixtures';

import { formatError } from './libraryError';
import { loadLibrary } from './loadLibrary';

const loaded = (...stances: readonly object[]) =>
  loadLibrary([...referenceFiles, libraryFile('stances/a.json', ...stances)]);

const errorsOf = (...stances: readonly object[]) => {
  const result = loaded(...stances);
  return result.ok ? [] : result.errors.map(formatError);
};

const [neutral] = stance.combos;
const combo = must(neutral, 'The combo');
const swing = { hits: [{ multiplier: 1, count: 1 }] };

describe('a stance', () => {
  it('loads as written, by id', () => {
    const result = loaded(stance);
    expect(result.ok && result.library.stances.get('test-stance')).toEqual(stance);
  });

  it.each([
    ['a misspelt field', { combos: [{ ...combo, duraton: 2 }] }, 'combos[0]: Unrecognized key'],
    ['no swings', { combos: [{ ...combo, swings: [] }] }, 'combos[0].swings: Too small'],
    [
      'a swing with no hits',
      { combos: [{ ...combo, swings: [{ hits: [] }] }] },
      'combos[0].swings[0].hits: Too small',
    ],
    [
      'a physical multiplier of an element',
      {
        combos: [
          { ...combo, swings: [{ hits: [{ multiplier: 1, count: 1, physical: { heat: 2 } }] }] },
        ],
      },
      'combos[0].swings[0].hits[0].physical: Unrecognized key: "heat"',
    ],
    [
      'two combos for one input',
      { combos: [combo, combo] },
      'combos[1].input: Another combo has the input "neutral"',
    ],
    [
      'a combo with some swings timed and some not',
      { combos: [{ ...combo, swings: [{ ...swing, seconds: 1 }, swing] }] },
      'combos[0].swings: Time every swing, or none',
    ],
    ['an unknown class', { class: 'greatsword' }, 'class: "greatsword" is not a weapon class'],
  ])('refuses %s', (_name, change, message) => {
    expect(errorsOf({ ...stance, ...change })).toEqual([
      expect.stringContaining(`stances/a.json: items[0].${message}`),
    ]);
  });

  it('inflicts only statuses in statuses.json', () => {
    const procs = { multiplier: 1, count: 1, forcedProcs: [{ status: 'nowhere', count: 1 }] };
    const swings = [{ hits: [procs] }];
    expect(errorsOf({ ...stance, combos: [{ ...combo, swings }] })).toEqual([
      'stances/a.json: items[0].combos[0].swings[0].hits[0].forcedProcs[0].status: No status "nowhere" in statuses.json',
    ]);
  });
});
