import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { library, moduleOf } from '@/testing/library';

import { bitReader, bitWriter } from './bits';
import { codeOf, ID_BITS, idsOf, UNKNOWN_ID } from './ids';
import { readValue, writeValue } from './values';

const ids = idsOf(library);

const written = (value: unknown) => {
  const bits = bitWriter();
  writeValue(value, { bits, ids });
  return bits.text();
};

const again = (value: unknown) => readValue({ bits: bitReader(written(value)), ids });

const blaze = { moduleId: 'blaze', rank: moduleOf('blaze').rank?.max };

describe('a packed value', () => {
  it('reads as it was written, whatever JSON it is', () => {
    fc.assert(
      fc.property(fc.jsonValue(), (value) => {
        // JSON has no -0, which fast-check makes.
        const json: unknown = JSON.parse(JSON.stringify(value));
        expect(again(json)).toEqual(json);
      }),
      { numRuns: 500 },
    );
  });

  it.each([
    ['a decimal as short as it shows', [203.1, -72.9, 1.46, 0.07]],
    ['one with more decimals, or too long to count', [0.333, 1 / 3, 1e21, 2 ** 60, -1e-9]],
    ['text of any alphabet, and a Q', ['Viral, Corrosive', 'Q', 'Pěnkava ’👾', '', '\ud83d']],
    [
      'a full build’s slots, one short of them, and more keys',
      [
        { 0: 1, 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, exilus: 1 },
        { 0: 1, 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 7: 1 },
        { odd: 1, 8: 2 },
      ],
    ],
    [
      'a module at its highest rank, at another, with none, and with a strength',
      [
        blaze,
        { ...blaze, rank: 1 },
        { moduleId: 'blaze' },
        { moduleId: 'blaze', abilityStrength: 1.44 },
        { moduleId: 'user:mine', rank: 3 },
      ],
    ],
  ])('reads %s', (_, value) => {
    expect(again(value)).toEqual(value);
  });

  it('writes a module at its highest rank in five characters', () => {
    expect(written(blaze)).toHaveLength(5);
  });

  it('reads an id the library no longer has as an unknown one', () => {
    const bits = bitWriter();
    bits.put(1, 3);
    bits.put(codeOf('gone-from-the-library'), ID_BITS);
    expect(readValue({ bits: bitReader(bits.text()), ids })).toBe(UNKNOWN_ID);
  });

  it('throws where it is cut short, or isn’t a link’s text', () => {
    const text = written(['madurai', blaze, 'Viral']);
    expect(() => readValue({ bits: bitReader(text.slice(0, -2)), ids })).toThrow('cut short');
    expect(() => bitReader('a!')).toThrow('Not a link');
  });
});
