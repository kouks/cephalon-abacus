/** One step of splitmix32: a well-mixed 32-bit number from a counter, to seed a generator with. */
const mix32 = (counter: number): number => {
  let z = counter >>> 0;
  z = Math.imul(z ^ (z >>> 16), 0x85ebca6b);
  z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35);
  return (z ^ (z >>> 16)) >>> 0;
};

const GOLDEN = 0x9e3779b9;

/** The seeds of a run of fights: splitmix32 from the scenario's seed, one for each (BIBLE §9). */
export const seedsFrom = (seed: number, count: number): readonly number[] =>
  Array.from({ length: count }, (_, index) => mix32(seed + GOLDEN * (index + 1)));

const rotl = (value: number, by: number) => ((value << by) | (value >>> (32 - by))) >>> 0;

type State = readonly [number, number, number, number];

/** xoshiro128** from four 32-bit words of state: the next number, in [0, 2^32), each call. */
export const xoshiro128 = ([s0, s1, s2, s3]: State): (() => number) => {
  let [a, b, c, d] = [s0, s1, s2, s3];
  return () => {
    const result = Math.imul(rotl(Math.imul(b, 5), 7), 9) >>> 0;
    const t = (b << 9) >>> 0;
    c = (c ^ a) >>> 0;
    d = (d ^ b) >>> 0;
    b = (b ^ c) >>> 0;
    a = (a ^ d) >>> 0;
    c = (c ^ t) >>> 0;
    d = rotl(d, 11);
    return result;
  };
};

/**
 * Draws in [0, 1) from a seed, for a drawing roller (BIBLE §9): xoshiro128**, its state filled by
 * splitmix32. The same seed draws the same numbers everywhere.
 */
export const seededDraws = (seed: number): (() => number) => {
  const word = (index: number) => mix32(seed + GOLDEN * index);
  const next = xoshiro128([word(1), word(2), word(3), word(4)]);
  return () => next() / 2 ** 32;
};
