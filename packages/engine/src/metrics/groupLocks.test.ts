import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { groupSetupOf } from '@/testing/group';
import { attackOf, simulateBuild } from '@/testing/metrics';

type Place = readonly [x: number, y: number];

type Locking = {
  /** The brutes' places, the target's first. */
  readonly at: readonly Place[];
  readonly locksOn: object;
  readonly change?: object;
  readonly duration?: number;
  readonly mode: string;
};

/** What each brute takes from the test rifle's shots, 1 damage each, 8 a second, 45 a magazine. */
const takenOf = ({ at, locksOn, change = {}, duration = 0.1, mode }: Locking) => {
  const attack = attackOf('lock', { damage: { impact: 1 }, statusChance: 0, locksOn, ...change });
  const placed = at.map(([x, y]) => ({ id: 'brute', x, y }));
  const scenario = { duration, mode, group: { placed, targeting: { rule: 'value' } } };
  const fight = simulateBuild(groupSetupOf({ attacks: [attack], scenario }));
  return must(fight.timeline.group, 'A group fight').enemies.map(
    ({ taken }) => taken.asTarget + taken.splash,
  );
};

const TARGET: Place = [0, 10];
/** 5.7°, 36.9° and 71.6° off the aim, 10 m, 50 m and 31.6 m from the player. */
const AROUND: readonly Place[] = [TARGET, [1, 10], [30, 40], [-30, 10]];

describe.each(['expected', 'montecarlo'])('a shot that locks on, in %s (BIBLE §18)', (mode) => {
  const hitOf = (locking: Omit<Locking, 'at' | 'mode'>) =>
    takenOf({ at: AROUND, ...locking, mode }).map((taken) => taken > 0);

  it('locks the nearest its aim, without an angle: the Tenet Diplos’s (ABA-644)', () => {
    expect(hitOf({ locksOn: { targets: 2 } })).toEqual([true, true, true, false]);
    expect(hitOf({ locksOn: { targets: 3 } })).toEqual([true, true, true, true]);
    expect(hitOf({ locksOn: { targets: 2, angle: 10 } })).toEqual([true, true, false, false]);
  });

  it('locks none past its range', () => {
    const change = { range: 40 };
    expect(hitOf({ locksOn: { targets: 2 }, change })).toEqual([true, true, false, true]);
  });

  it('spends the shot’s ammo again on each it locks, so it reloads sooner (ABA-644)', () => {
    // In 3 s: 24 shots of a magazine, or 15 at 3 rounds each and the reload's 2 s.
    const at = AROUND.slice(0, 3);
    const [free = 0] = takenOf({ at, locksOn: { targets: 2 }, duration: 3, mode });
    const [spent = 0] = takenOf({ at, locksOn: { targets: 2, spends: true }, duration: 3, mode });
    expect(free).toBeGreaterThan(0);
    expect(spent / free).toBeCloseTo(15 / 24, 9);
  });
});
