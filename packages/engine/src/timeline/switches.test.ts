import { describe, expect, it } from 'vitest';

import type { Trigger } from '@abacus/data/schema/condition';

import type { Conditional } from '@/build/types';

import { NO_STATUSES } from './statuses';
import { earned, stacksNow } from './switches';

/** Galvanized Aptitude's kill stacks: at most 2, for 20 s, as each decay has them run out. */
const galvanized = (decay: 'one' | 'all' | 'stepped'): Conditional => ({
  key: 'buff',
  source: { id: 'buff', name: 'Buff' },
  trigger: 'onKill',
  state: 'off',
  maxStacks: 2,
  stacks: 0,
  stacking: { max: 2, perTrigger: 1, decay, duration: 20 },
});

/** The stacks at each time, after kills at 0 s and 5 s, each as likely as its share. */
const after = (decay: 'one' | 'all' | 'stepped', shares: readonly [number, number] = [1, 1]) => {
  const conditionals = [galvanized(decay)];
  const kills = [0, 5].map((at, kill) => ({
    at,
    met: new Map<Trigger, number>([['onKill', shares[kill] ?? 0]]),
  }));
  const switches = kills.reduce(
    (sofar, { at, met }) => earned(conditionals, sofar, { met, at }),
    NO_STATUSES,
  );
  return [19, 21, 24, 26, 44, 46].map((at) => stacksNow(conditionals, switches, at).get('buff'));
};

describe('how kill stacks run out (BIBLE §13)', () => {
  it('drops one at a time with decay stepped, the timer starting again (T-75)', () => {
    expect(after('stepped')).toEqual([2, 2, 2, 1, 1, 0]);
  });

  it('runs each out on its own timer with decay one (T-66)', () => {
    expect(after('one')).toEqual([2, 1, 1, 0, 0, 0]);
  });

  it('runs them all out together with decay all', () => {
    expect(after('all')).toEqual([2, 2, 2, 0, 0, 0]);
  });

  it('drops whole stacks first in expected value, the share last', () => {
    expect(after('stepped', [0.5, 1])).toEqual([1.5, 1.5, 1.5, 0.5, 0.5, 0]);
  });
});
