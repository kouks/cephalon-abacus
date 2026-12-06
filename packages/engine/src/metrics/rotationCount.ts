import { comboMultiplier } from '@/build/combo';

/** Rounding in the count can leave a whole swing a hair over: a swing that gets there is one. */
const EPSILON = 1e-9;

/** By this many cycles a rotation goes round the same few, or it never will: then the last half. */
const MOST_CYCLES = 100;

/**
 * From a count to another, with the points each swing adds: the firing mode's one swing, or a stance
 * combo's swings in order, round and round, from the one it starts at. They add up to more than none.
 */
export type Climb = {
  readonly from: number;
  readonly to: number;
  readonly points: readonly number[];
  /** The swing it starts at, from 0. Absent: the first. */
  readonly start?: number;
  /** The swing after a heavy attack is the first (`heavyRestartsCombo`, T-68). Absent: it is. */
  readonly restarts?: boolean;
};

const sumOf = (points: readonly number[]) => points.reduce((sum, each) => sum + each, 0);

/** The count before a swing of a climb: the rounds of the combo before it, and its round's swings. */
const countBefore = ({ from, points, start = 0 }: Climb, swing: number) => {
  const rounds = Math.floor(swing / points.length);
  const turned = [...points.slice(start), ...points.slice(0, start)];
  return from + rounds * sumOf(points) + sumOf(turned.slice(0, swing % points.length));
};

/** Whole swings, each adding its points, from a count until it gets to another. */
export const swingsTo = (climb: Climb): number => {
  let swings = 0;
  while (countBefore(climb, swings) < climb.to - EPSILON) swings += 1;
  return swings;
};

/** Swings by their place in the combo and the multiplier they are at, and how many. */
export type ByMultiplier = {
  readonly swing: number;
  readonly multiplier: number;
  readonly count: number;
};

/** Steps added up by place and multiplier, in order, each this much of a cycle. */
const tally = (steps: readonly ByMultiplier[], share: number): readonly ByMultiplier[] => {
  const counts = new Map<string, ByMultiplier>();
  for (const step of steps) {
    const key = `${step.multiplier} ${step.swing}`;
    counts.set(key, { ...step, count: (counts.get(key)?.count ?? 0) + step.count * share });
  }
  return [...counts.values()].sort(
    (one, other) => one.multiplier - other.multiplier || one.swing - other.swing,
  );
};

/** The swings of a climb, each at the count before its own points (BIBLE §12). */
export const swingsByMultiplier = (climb: Climb, most: number) =>
  tally(
    Array.from({ length: swingsTo(climb) }, (_, each) => ({
      swing: ((climb.start ?? 0) + each) % climb.points.length,
      multiplier: comboMultiplier(countBefore(climb, each), most),
      count: 1,
    })),
    1,
  );

/** Where a cycle starts: the count, and the swing. */
type Start = { readonly from: number; readonly start: number };

/** A cycle: the count and swing it starts at, and the count its swings get to. */
export type Settled = Start & { readonly reached: number };

/**
 * The cycles a rotation goes round once it is steady: from what the heavy attack keeps of the count
 * the swings got to. A heavy attack keeps at most 90%, so it gets nearer them each cycle; where the
 * points a swing adds aren't whole, it can go round a few counts, not one.
 */
export const settle = (keep: (count: number) => number, climb: Climb): readonly Settled[] => {
  const cycleFrom = (at: Start) => ({
    ...at,
    reached: countBefore({ ...climb, ...at }, swingsTo({ ...climb, ...at })),
  });
  const nextOf = (at: Start): Start => ({
    from: keep(cycleFrom(at).reached),
    start:
      climb.restarts === false
        ? (at.start + swingsTo({ ...climb, ...at })) % climb.points.length
        : 0,
  });
  const isAt = (at: Start) => (each: Start) =>
    each.start === at.start && Math.abs(each.from - at.from) < EPSILON;
  const seen: Start[] = [];
  let at: Start = { from: climb.from, start: climb.start ?? 0 };
  for (let cycle = 0; cycle < MOST_CYCLES; cycle += 1) {
    const again = seen.findIndex(isAt(at));
    if (again >= 0) return seen.slice(again).map(cycleFrom);
    seen.push(at);
    at = nextOf(at);
  }
  return seen.slice(MOST_CYCLES / 2).map(cycleFrom);
};

/** A steady rotation's swings and heavy attacks a cycle, by multiplier, on average over its cycles. */
export const steadyCounts = (keep: (count: number) => number, climb: Climb, most: number) => {
  const cycles = settle(keep, climb);
  const swings = cycles.flatMap((at) => swingsByMultiplier({ ...climb, ...at }, most));
  const heavies = cycles.map(({ reached }) => ({
    swing: 0,
    multiplier: comboMultiplier(reached, most),
    count: 1,
  }));
  const share = 1 / cycles.length;
  return { swings: tally(swings, share), heavies: tally(heavies, share) };
};
