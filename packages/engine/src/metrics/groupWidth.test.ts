import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { RIFLE, groupSetupOf } from '@/testing/group';
import { simulateBuild } from '@/testing/metrics';

type Place = readonly [x: number, y: number];
type Shot = {
  readonly change: object;
  readonly places: readonly Place[];
  /** A heavy, which value targeting takes first, at one of the places. */
  readonly heavy?: number;
  readonly mode: string;
};

/** What each enemy at these places took of one shot. */
const takenOf = ({ change, places, heavy, mode }: Shot) => {
  const placed = places.map(([x, y], index) => ({ id: index === heavy ? 'brute' : 'grunt', x, y }));
  const result = simulateBuild(
    groupSetupOf({
      attacks: [{ ...RIFLE, ...change }],
      scenario: { mode, duration: 0.1, group: { placed, targeting: { rule: 'value' } } },
    }),
  );
  return must(result.timeline.group, 'A group fight').enemies.map(
    ({ taken }) => taken.asTarget + taken.splash,
  );
};

/** Which of them it hit. */
const hitOf = (shot: Shot) => takenOf(shot).map((taken) => taken > 0);

const ALL = { throughBodies: 'all' };

/** The target 10 m away, and others 1 m and 2 m to its side, 1 m behind it. */
const ABREAST: readonly Place[] = [
  [0, 10],
  [1, 11],
  [2, 11],
];

/** Four in a file, the last of them the target. */
const FILE: readonly Place[] = [
  [0, 10],
  [0, 11],
  [0, 12],
  [0, 13],
];

describe.each(['expected', 'montecarlo'])('a shot’s width in a group, in %s (ABA-597)', (mode) => {
  it.each([
    ['a line', undefined, [true, false, false]],
    ['1.4 m, just short of the first', 1.4, [true, false, false]],
    ['1.6 m', 1.6, [true, true, false]],
    ['3 m, just short of the second', 3.4, [true, true, false]],
    ['3.6 m', 3.6, [true, true, true]],
  ])('hits those whose bodies half of it reaches: %s', (_, width, expected) => {
    const change = { ...ALL, ...(width === undefined ? {} : { width }) };
    expect(hitOf({ change, places: ABREAST, mode })).toEqual(expected);
  });

  it('hits one right beside the target', () => {
    const places: Place[] = [
      [0, 10],
      [1, 10],
      [-1, 10],
    ];
    expect(hitOf({ change: { ...ALL, width: 3 }, places, mode })).toEqual([true, true, true]);
  });

  it('never hits one behind the player', () => {
    const places: Place[] = [
      [0, 10],
      [0, -2],
    ];
    const change = { ...ALL, width: 3 };
    expect(hitOf({ change, places, heavy: 0, mode })).toEqual([true, false]);
  });

  it('stops at the target without punch-through, however wide', () => {
    expect(hitOf({ change: { width: 8 }, places: ABREAST, mode })).toEqual([true, false, false]);
  });

  it('takes a body’s punch-through for each enemy beside the line too', () => {
    const change = { punchThrough: 0.5, width: 8 };
    expect(hitOf({ change, places: ABREAST, mode })).toEqual([true, true, false]);
  });

  it('hits those in front of its target, each as hard, where it gets through them', () => {
    const [first = 0, ...rest] = takenOf({ change: ALL, places: FILE, heavy: 3, mode });
    expect(first).toBeGreaterThan(0);
    expect(rest).toEqual([first, first, first]);
  });

  it('counts those in front against its punch-through, or goes past them', () => {
    const through = { punchThrough: 1 };
    const heavy = 1;
    expect(hitOf({ change: through, places: FILE, heavy, mode })).toEqual([
      true,
      true,
      true,
      false,
    ]);
    const short = { change: through, places: FILE, heavy: 3, mode };
    expect(hitOf(short)).toEqual([false, false, false, true]);
  });

  it('takes a body’s punch-through for a target it kills too', () => {
    const change = { punchThrough: 0.5, damage: { impact: 9999 } };
    expect(hitOf({ change, places: FILE, mode })).toEqual([true, true, false, false]);
  });

  it('leaves one in front of the target to a beam of its own, where the weapon has more', () => {
    const ramp = { rampStartPct: 1, rampTime: 0.1, decayDelay: 0, decayTime: 0 };
    const beam = { ...ramp, locksOn: { targets: 1, angle: 10 } };
    const change = { shotType: 'continuous', beam, flags: ['mergeMultishotHits'] };
    const places = FILE.slice(0, 2);
    expect(hitOf({ change, places, heavy: 1, mode })).toEqual([true, true]);
  });

  it('meets those in front at their own distance, with what each before them takes', () => {
    const falloff = { start: 0, end: 75, minPct: 0 };
    const change = { ...ALL, falloff, rangePerEnemy: 15 };
    const [first = 0, second = 0, third = 0] = takenOf({ change, places: FILE, heavy: 3, mode });
    const at = (metres: number) => 1 - metres / 75;
    expect(second / first).toBeCloseTo(at(11 + 15) / at(10), 9);
    expect(third / first).toBeCloseTo(at(12 + 30) / at(10), 9);
  });
});
