import fc from 'fast-check';
import { expect, it } from 'vitest';

import { factor } from '@/resolve/factors/factor';
import type { Factor, FactorName } from '@/trace/hitTrace';

import { withShares } from './burstFactors';

const NAMES: readonly FactorName[] = ['crit', 'armor', 'faction', 'reduction', 'fireRate', 'share'];

/** A base and what multiplies it, at least a little away from no gain at all. */
const chain = fc
  .tuple(
    fc.double({ min: 1, max: 1000, noNaN: true }),
    fc.array(fc.double({ min: 0.01, max: 100, noNaN: true }), { minLength: 1, maxLength: 6 }),
  )
  .filter(([, values]) => Math.abs(values.reduce((sum, value) => sum + Math.log(value), 0)) > 1e-3);

const factorsOf = (base: number, values: readonly number[]): readonly Factor[] => [
  factor('base', base),
  ...values.map((value, index) => factor(NAMES[index] ?? 'crit', value)),
];

const sharesOf = (factors: readonly Factor[]) => withShares(factors).map(({ share }) => share);

it('gives each factor a share of the gain from the base, and they add up to 100%', () => {
  fc.assert(
    fc.property(chain, ([base, values]) => {
      const shares = sharesOf(factorsOf(base, values));
      expect(shares[0]).toBe(0);
      expect(shares.reduce((sum, share) => sum + share, 0)).toBeCloseTo(1, 9);
    }),
  );
});

it('gives each factor the same share whatever order the others are in', () => {
  fc.assert(
    fc.property(chain, ([base, values]) => {
      const forward = sharesOf(factorsOf(base, values)).slice(1);
      const backward = sharesOf(factorsOf(base, values.toReversed())).slice(1);
      // Near no gain a share runs into the thousands, and the other order moves it by an ulp of that.
      backward.toReversed().forEach((share, index) => {
        const other = forward[index] ?? Number.NaN;
        expect(Math.abs(share - other)).toBeLessThanOrEqual(1e-9 * Math.max(1, Math.abs(other)));
      });
    }),
  );
});

it('gives a factor below 1 a share of the other sign to the gain', () => {
  fc.assert(
    fc.property(chain, ([base, values]) => {
      const gain = values.reduce((product, value) => product * value, 1);
      sharesOf(factorsOf(base, values))
        .slice(1)
        .forEach((share, index) => {
          const value = values[index] ?? 1;
          if (value !== 1) expect(share < 0).toBe(value < 1 !== gain < 1);
        });
    }),
  );
});
