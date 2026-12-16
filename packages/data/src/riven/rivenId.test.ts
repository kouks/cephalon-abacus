import { describe, expect, it } from 'vitest';

import { rivenIdOf } from './rivenId';
import { type RivenInput, rivenOf } from './rivenOf';

const FELARX: RivenInput = {
  name: 'Felarx Critatis',
  gameVersion: '44.1.4.1',
  slot: 'primary',
  classes: ['shotgun'],
  family: 'felarx',
  stats: [
    { stat: 'critChance', shown: 136.7 },
    { stat: 'multishot', shown: 64 },
    { stat: 'zoom', shown: -30 },
  ],
};

const idOf = (input: RivenInput) => {
  const made = rivenOf(input);
  if (!made.ok) throw new Error(made.problems.join('\n'));
  return made.module.id;
};

describe('rivenIdOf (ABA-509)', () => {
  it('is the same in every browser: a hash of what makes the riven', () => {
    expect(idOf(FELARX)).toBe('user:riven-c78bb05e');
  });

  it('is the same whatever order the stats were typed in, or the name and version', () => {
    const reordered = { ...FELARX, stats: [...FELARX.stats].reverse() };
    const renamed = { ...FELARX, name: 'Felarx Prime riven', gameVersion: '45.0.3' };
    expect(idOf(reordered)).toBe(idOf(FELARX));
    expect(idOf(renamed)).toBe(idOf(FELARX));
  });

  it.each([
    ['a value', { stats: [{ stat: 'critChance', shown: 136.6 }, ...FELARX.stats.slice(1)] }],
    [
      'a value its line rounds alike',
      { stats: FELARX.stats.map((each) => ({ ...each, shown: each.shown + 0.01 })) },
    ],
    [
      'a stat no bucket models',
      { stats: [...FELARX.stats.slice(0, 2), { stat: 'zoom', shown: -31 }] },
    ],
    ['its polarity', { polarity: 'madurai' }],
    ['its drain', { drain: 14 }],
    ['its weapon', { family: 'felarx-prime' }],
    ['its class', { classes: ['rifle'] }],
  ] as const)('differs where %s differs', (_, change) => {
    expect(idOf({ ...FELARX, ...change })).not.toBe(idOf(FELARX));
  });

  it('reads the parts of a kept riven as rivenOf makes them', () => {
    const made = rivenOf(FELARX);
    if (!made.ok) throw new Error(made.problems.join('\n'));
    expect(rivenIdOf(JSON.parse(JSON.stringify(made.module)) as typeof made.module)).toBe(
      made.module.id,
    );
  });
});
