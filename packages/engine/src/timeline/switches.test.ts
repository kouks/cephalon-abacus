import { describe, expect, it } from 'vitest';

import type { Trigger } from '@abacus/data/schema/condition';

import type { Conditional } from '@/build/types';
import type { Roller } from '@/resolve/roller';
import { drawingRoller, EXPECTED_ROLLER } from '@/resolve/roller';

import { NO_STATUSES } from './statuses';
import { earned, isEarning, stacksNow } from './switches';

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
    (sofar, { at, met }) => earned(conditionals, sofar, { met, at, roller: EXPECTED_ROLLER }),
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

  it('keeps them all fight without a duration (Melee Crescendo)', () => {
    const stacking = { max: 2, perTrigger: 1, decay: 'all' } as const;
    const conditionals = [{ ...galvanized('all'), stacking }];
    const met = new Map<Trigger, number>([['onKill', 1]]);
    const switches = earned(conditionals, NO_STATUSES, { met, at: 0, roller: EXPECTED_ROLLER });
    expect(stacksNow(conditionals, switches, 1e6).get('buff')).toBe(1);
  });
});

/** Arcane Rage: on a headshot, 15% of the time, one stack for 24 s. */
const rage: Conditional = {
  ...galvanized('all'),
  trigger: 'onHeadshot',
  maxStacks: 1,
  stacking: { max: 1, perTrigger: 1, decay: 'all', duration: 24, chance: 0.15 },
};

const rageAfter = (headshots: number, roller: Roller) => {
  const met = new Map<Trigger, number>([['onHeadshot', headshots]]);
  const switches = earned([rage], NO_STATUSES, { met, at: 0, roller });
  return stacksNow([rage], switches, 1).get('buff');
};

describe('a trigger that gives stacks by chance (BIBLE §13, ABA-126)', () => {
  it('gives its share in expected value', () => {
    expect(rageAfter(1, EXPECTED_ROLLER)).toBeCloseTo(0.15, 12);
    expect(rageAfter(0.5, EXPECTED_ROLLER)).toBeCloseTo(0.075, 12);
  });

  it('draws each time in Monte Carlo', () => {
    expect(
      rageAfter(
        1,
        drawingRoller(() => 0.1),
      ),
    ).toBe(1);
    expect(
      rageAfter(
        1,
        drawingRoller(() => 0.2),
      ),
    ).toBe(0);
  });
});

describe('triggers a fight never meets (ABA-126)', () => {
  it('stay as the scenario sets them', () => {
    const players = ['onRoll', 'onAbilityCast', 'onOwnShieldBreak', 'onWeaponSwap'] as const;
    for (const trigger of ['onDamaged', 'onMeleeKill', 'onWallLatch', ...players] as const) {
      expect(isEarning({ ...galvanized('all'), trigger })).toBe(false);
    }
  });
});
