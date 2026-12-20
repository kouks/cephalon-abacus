import { comboCount, type Combo } from '@/build/combo';

/** The points a second the initial combo grows back at, once a heavy attack spends it (the wiki's Melee Combo). */
export const REGROWTH = 40;

/** A melee weapon's counter in a fight: its count, when it was set, and when its timer runs out. */
export type ComboState = {
  readonly count: number;
  readonly since: number;
  readonly until: number;
};

/** A fight starts at the build's count, with the whole of its timer. */
export const comboStart = ({ count, duration }: Combo): ComboState => ({
  count,
  since: 0,
  until: duration,
});

type When = {
  readonly at: number;
  /** How long before `at` the timer stood still: a heavy attack's wind-up. */
  readonly paused?: number | undefined;
};

/**
 * The count at a moment (the wiki's Melee Combo): once its timer has run out, no more than the
 * initial combo, and below the initial combo, what has grown back at 40 a second since it was set.
 * A companion's hits add to it all the while, and keep the timer from running out (Tandem Bond).
 */
export const countAt = (state: ComboState, { at, paused = 0 }: When, rules: Combo) => {
  const { count, since, until } = state;
  const { initial, most, perSecond = 0 } = rules;
  const left = perSecond === 0 && at - paused > until ? Math.min(count, initial) : count;
  const regrown = left < initial ? Math.min(initial, left + REGROWTH * (at - since)) : left;
  return Math.min(regrown + perSecond * (at - since), comboCount(most));
};

type Gain = { readonly at: number; readonly points: number };

/** The counter once hits add points: it stops at its most, 220 for 12x, and its timer starts again. */
export const withPoints = (state: ComboState, { at, points }: Gain, rules: Combo) => ({
  count: Math.min(countAt(state, { at }, rules) + points, comboCount(rules.most)),
  since: at,
  until: at + rules.duration,
});
