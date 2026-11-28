import { describe, expect, it } from 'vitest';

import { procOf } from '@/testing/tick';
import type { DotTrace } from '@/trace/hitTrace';

import { stackDotOf } from './stackDot';

const { built } = procOf({ status: 'gas-cloud' });

/** A crit tier of a proc a hit inflicts: the tier, how likely it is, and its seed. */
const dotOf = (
  status: string,
  [tier, chance, seed]: readonly [number, number, number],
): DotTrace => ({
  status,
  count: 1,
  tier,
  chance,
  seed,
  factors: [],
  damage: 0,
  times: [0, 1, 2, 3, 4, 5],
});

describe('what a proc carries onto its stack, if its status ticks together (T-51)', () => {
  it('is its seed over the crit tiers it can be of, with no tier of its own', () => {
    const dots = [dotOf('gas-cloud', [0, 0.75, 100]), dotOf('gas-cloud', [1, 0.25, 200])];
    expect(stackDotOf('gas-cloud', { built, dots })).toEqual({ seed: 125, built });
  });

  it('is the one tier that can happen, and leaves out those that can’t and other statuses', () => {
    const dots = [
      dotOf('gas-cloud', [0, 0, 100]),
      dotOf('gas-cloud', [1, 1, 200]),
      dotOf('bleed', [0, 1, 9]),
    ];
    expect(stackDotOf('gas-cloud', { built, dots })).toEqual({ seed: 200, tier: 1, built });
  });

  it('is nothing for a status whose procs tick on their own, or that doesn’t tick', () => {
    const dots = [dotOf('bleed', [0, 1, 100])];
    expect(stackDotOf('bleed', { built, dots })).toBeUndefined();
    expect(stackDotOf('virus', { built, dots })).toBeUndefined();
  });
});
