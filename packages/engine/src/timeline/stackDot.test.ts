import { describe, expect, it } from 'vitest';

import { procOf } from '@/testing/tick';
import type { DotTrace } from '@/trace/hitTrace';

import { carriedOn, stackDotOf } from './stackDot';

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
  made: { kept: [], tier: 1, procs: 1 },
  factors: [],
  damage: 0,
  times: [0, 1, 2, 3, 4, 5],
});

describe('what a proc carries onto its stack, if its status ticks (T-51)', () => {
  it('is its seed over the crit tiers it can be of, each as likely as it is', () => {
    const dots = [dotOf('gas-cloud', [0, 0.75, 100]), dotOf('gas-cloud', [1, 0.25, 200])];
    expect(stackDotOf('gas-cloud', { built, dots }, 3)).toEqual({ seed: 125, built, since: 3 });
  });

  it('counts a tier that can’t happen for nothing, and leaves out other statuses', () => {
    const dots = [
      dotOf('gas-cloud', [0, 0, 100]),
      dotOf('gas-cloud', [1, 1, 200]),
      dotOf('bleed', [0, 1, 9]),
    ];
    expect(stackDotOf('gas-cloud', { built, dots }, 3)).toEqual({ seed: 200, built, since: 3 });
  });

  it('counts each tier once, though a hit that procs the status twice lists it twice', () => {
    const dots = [dotOf('gas-cloud', [0, 1, 100]), dotOf('gas-cloud', [0, 1, 100])];
    expect(stackDotOf('gas-cloud', { built, dots }, 3)).toEqual({ seed: 100, built, since: 3 });
  });

  it('is one proc’s of a status whose procs tick on their own, as one stack of their seeds (T-77)', () => {
    const three = { ...dotOf('bleed', [0, 1, 300]), made: { kept: [], tier: 1, procs: 3 } };
    expect(stackDotOf('bleed', { built, dots: [three] }, 3)?.seed).toBe(100);
  });

  it('is nothing for a status that doesn’t tick', () => {
    expect(stackDotOf('virus', { built, dots: [] }, 3)).toBeUndefined();
  });
});

describe('what the hits behind the stacks on an enemy dealt (T-139)', () => {
  const stack = (amount: number, seed: number, endsAt = 9) => ({
    ...{ amount, duration: 6, endsAt },
    dot: { seed, built, since: 3 },
  });

  it('is the mean of the live stacks of each status that ticks', () => {
    const bare = { amount: 4, duration: 6, endsAt: 9 };
    const statuses = new Map([
      ['poison', [stack(1, 900, 2), stack(1, 150), stack(1, 300)]],
      ['virus', [bare]],
    ]);
    expect([...carriedOn(statuses, 5)]).toEqual([['poison', { stacks: 2, dealt: 225 }]]);
  });
});
