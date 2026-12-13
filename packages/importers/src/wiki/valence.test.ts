import { describe, expect, it } from 'vitest';

import { valenceOf } from './valence';

describe('a weapon that can carry a bonus element (ABA-343)', () => {
  it.each([
    ['a Kuva weapon', ['Grineer', 'Kuva Lich']],
    ['a Tenet weapon', ['Corpus', 'Tenet']],
    ['a Coda weapon', ['Infested', 'Technocyte Coda']],
  ])('is %s, by its traits', (_, traits) => {
    expect(valenceOf({ Traits: traits })).toEqual({ valence: true });
  });

  it.each([
    ['a Tenno weapon', { Traits: ['Tenno'] }],
    ['a Vandal', { Traits: ['Corpus', 'Vandal'] }],
    ['one with no traits', {}],
  ])('is not %s', (_, weapon) => {
    expect(valenceOf(weapon)).toEqual({});
  });
});
