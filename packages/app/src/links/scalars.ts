import type { BitReader, BitWriter } from './bits';
import { ID_BITS, type Ids } from './ids';
import { VALUES } from './words';

export type To = { readonly bits: BitWriter; readonly ids: Ids };
export type From = { readonly bits: BitReader; readonly ids: Ids };

/** One way to write a JSON value: how, or nothing where the value isn't one it can; and its reader. */
export type Kind = {
  readonly write: (value: unknown, to: To) => (() => void) | undefined;
  readonly read: (from: From) => unknown;
};

/** A word's place is written four bits at a time, so the first 16 fit in five. */
export const WORD_BITS = 4;
/** A length, and a number's digits, three at a time. */
export const COUNT_BITS = 3;

const places = new Map(VALUES.map((value, place) => [JSON.stringify(value), place]));

/** What the table holds at a place: a link from a newer version of the app may name one it lacks. */
export const at = <T>(table: readonly T[], place: number) => {
  if (place >= table.length) throw new Error('The link names a word this version lacks');
  return table[place];
};

export const word: Kind = {
  write: (value, { bits }) => {
    const place = places.get(JSON.stringify(value));
    if (place === undefined) return undefined;
    return () => {
      bits.putCount(place, WORD_BITS);
    };
  },
  read: ({ bits }) => at(VALUES, bits.takeCount(WORD_BITS)),
};

export const id: Kind = {
  write: (value, { bits, ids }) => {
    const code = typeof value === 'string' ? ids.codeOf(value) : undefined;
    if (code === undefined) return undefined;
    return () => {
      bits.put(code, ID_BITS);
    };
  },
  read: ({ bits, ids }) => ids.idAt(bits.take(ID_BITS)),
};

/** The characters most labels are in, at six bits each: 64 leave no room for a Q. */
const LETTERS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPRSTUVWXYZ0123456789 ,-';

export const letters: Kind = {
  write: (value, { bits }) => {
    if (typeof value !== 'string') return undefined;
    const digits = Array.from(value, (letter) => LETTERS.indexOf(letter));
    if (digits.includes(-1)) return undefined;
    return () => {
      bits.putCount(digits.length, COUNT_BITS);
      for (const digit of digits) bits.put(digit, 6);
    };
  },
  read: ({ bits }) =>
    Array.from({ length: bits.takeCount(COUNT_BITS) }, () => LETTERS.charAt(bits.take(6))).join(''),
};

const putText = (bits: BitWriter, text: string) => {
  const codes = Array.from({ length: text.length }, (_, at) => text.charCodeAt(at));
  bits.putCount(codes.length, COUNT_BITS);
  for (const code of codes) bits.putCount(code, 7);
};

const takeText = (bits: BitReader) =>
  Array.from({ length: bits.takeCount(COUNT_BITS) }, () =>
    String.fromCharCode(bits.takeCount(7)),
  ).join('');

/** Any other text, most characters at eight bits each. */
export const text: Kind = {
  write: (value, { bits }) =>
    typeof value === 'string'
      ? () => {
          putText(bits, value);
        }
      : undefined,
  read: ({ bits }) => takeText(bits),
};

/** A number's decimals, up to two; three are for one spelled out: 0.333, or one too long to count. */
const SPELLED = 3;
const MOST = 1e12;
const decimalsOf = (value: number) =>
  Math.abs(value) < MOST
    ? ([0, 1, 2].find((decimals) => Number(value.toFixed(decimals)) === value) ?? SPELLED)
    : SPELLED;

export const number: Kind = {
  write: (value, { bits }) => {
    if (typeof value !== 'number') return undefined;
    const decimals = decimalsOf(value);
    return () => {
      bits.put(decimals, 2);
      if (decimals === SPELLED) {
        putText(bits, String(value));
        return;
      }
      bits.put(value < 0 ? 1 : 0, 1);
      bits.putCount(Number(Math.abs(value).toFixed(decimals).replace('.', '')), COUNT_BITS);
    };
  },
  read: ({ bits }) => {
    const decimals = bits.take(2);
    if (decimals === SPELLED) return Number(takeText(bits));
    const sign = bits.take(1) === 1 ? -1 : 1;
    return (sign * bits.takeCount(COUNT_BITS)) / 10 ** decimals;
  },
};
