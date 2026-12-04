import { comboCount, comboMultiplier } from '@/build/combo';

/** Rounding in the count can leave a whole swing a hair over: a swing that gets there is one. */
const EPSILON = 1e-9;

/** By this many cycles a rotation goes round the same few, or it never will: then the last half. */
const MOST_CYCLES = 100;

/** From a count to another, with the points each swing adds. */
export type Climb = { readonly from: number; readonly to: number; readonly points: number };

/** Whole swings, each adding its points, from a count until it gets to another. */
export const swingsTo = ({ from, to, points }: Climb): number =>
  Math.max(0, Math.ceil((to - from) / points - EPSILON));

/** The swings of a climb at each multiplier, each at the count before its own points (BIBLE §12). */
export const swingsByMultiplier = (climb: Climb, most: number) => {
  const swings = swingsTo(climb);
  const before = (count: number) => Math.min(swingsTo({ ...climb, to: count }), swings);
  const last = comboMultiplier(climb.from + (swings - 1) * climb.points, most);
  const steps: { readonly multiplier: number; readonly count: number }[] = [];
  for (let at = comboMultiplier(climb.from, most); swings > 0 && at <= last; at += 1) {
    const top = at === most ? Number.POSITIVE_INFINITY : comboCount(at + 1);
    const count = before(top) - before(comboCount(at));
    if (count > 0) steps.push({ multiplier: at, count });
  }
  return steps;
};

/** A cycle: the count it starts at, and the one its swings get to. */
export type Settled = { readonly from: number; readonly reached: number };

/**
 * The cycles a rotation goes round once it is steady: from what the heavy attack keeps of the count
 * the swings got to. A heavy attack keeps at most 90%, so it gets nearer them each cycle; where the
 * points a swing adds aren't whole, it can go round a few counts, not one.
 */
export const settle = (keep: (count: number) => number, climb: Climb): readonly Settled[] => {
  const cycleFrom = (from: number) => ({
    from,
    reached: from + swingsTo({ ...climb, from }) * climb.points,
  });
  const seen: number[] = [];
  let from = climb.from;
  for (let cycle = 0; cycle < MOST_CYCLES; cycle += 1) {
    const again = seen.findIndex((each) => Math.abs(each - from) < EPSILON);
    if (again >= 0) return seen.slice(again).map(cycleFrom);
    seen.push(from);
    from = keep(cycleFrom(from).reached);
  }
  return seen.slice(MOST_CYCLES / 2).map(cycleFrom);
};

export type ByMultiplier = { readonly multiplier: number; readonly count: number };

/** Steps of several cycles as one: each multiplier's share of a cycle. */
const merged = (steps: readonly ByMultiplier[], cycles: number): readonly ByMultiplier[] => {
  const counts = new Map<number, number>();
  for (const { multiplier, count } of steps) {
    counts.set(multiplier, (counts.get(multiplier) ?? 0) + count / cycles);
  }
  return [...counts]
    .sort(([one], [other]) => one - other)
    .map(([multiplier, count]) => ({ multiplier, count }));
};

/** A steady rotation's swings and heavy attacks a cycle, by multiplier, on average over its cycles. */
export const steadyCounts = (keep: (count: number) => number, climb: Climb, most: number) => {
  const cycles = settle(keep, climb);
  const swings = cycles.flatMap(({ from }) => swingsByMultiplier({ ...climb, from }, most));
  const heavies = cycles.map(({ reached }) => ({
    multiplier: comboMultiplier(reached, most),
    count: 1,
  }));
  return { swings: merged(swings, cycles.length), heavies: merged(heavies, cycles.length) };
};
