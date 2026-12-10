import { describe, expect, it } from 'vitest';

import type { Statuses } from './statuses';
import { NO_STATUSES } from './statuses';
import { upOver, uptimesOf } from './uptime';

const stack = (amount: number, endsAt: number) => ({ amount, duration: endsAt, endsAt });

describe('how long a status was up (BIBLE §9)', () => {
  it('is up while a whole stack is live, and counts each stack’s seconds', () => {
    expect(upOver([stack(1, 3), stack(1, 5)], 1, 4)).toEqual({ up: 3, stacks: 2 + 3 });
  });

  it('is up as likely as some share of a stack is live, in expected value', () => {
    // 0 to 2 s: 1 − 0.5 × 0.5 = 0.75; 2 to 4 s: 0.5; after 4 s: none.
    expect(upOver([stack(0.5, 2), stack(0.5, 4)], 0, 10)).toEqual({ up: 1.5 + 1, stacks: 1 + 2 });
  });

  it('leaves out stacks that ended before', () => {
    expect(upOver([stack(1, 1)], 2, 4)).toEqual({ up: 0, stacks: 0 });
  });

  it('adds up each stretch until the next change, to the end of the fight', () => {
    const viral = (endsAt: number): Statuses => new Map([['virus', [stack(1, endsAt)]]]);
    const kept = [
      { at: 0, statuses: viral(2), switches: NO_STATUSES },
      { at: 3, statuses: viral(10), switches: NO_STATUSES },
    ];
    const { statuses, switches } = uptimesOf(kept, 5);
    expect(statuses.get('virus')).toEqual({ up: 2 + 2, stacks: 4 });
    expect(switches.size).toBe(0);
  });
});
