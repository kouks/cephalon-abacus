import type { Conditional } from '@/build/types';

import type { Statuses } from './statuses';
import type { Met } from './switches';
import { isEarning } from './switches';

/** The switches, and how many times each that resets has met its reset since it last did. */
export type Counting = {
  readonly switches: Statuses;
  readonly resets: ReadonlyMap<string, number>;
};

const without = (switches: Statuses, key: string): Statuses =>
  new Map([...switches].filter(([each]) => each !== key));

/**
 * The switches once a moment's triggers counted toward their resets (BIBLE §13): one with
 * `resetOn` loses all its stacks once it has been met `resetAfter` times since it last did, once
 * where that is absent, and counts again from what is over: Secondary Enervate's 6 big crits,
 * Hata-Satya's reload.
 * shortcut: in expected value they go all at once when the expected count gets there.
 */
export const resetBy = (
  conditionals: readonly Conditional[],
  counting: Counting,
  met: Met,
): Counting =>
  conditionals.filter(isEarning).reduce((sofar, { key, stacking }) => {
    const { resetOn, resetAfter = 1 } = stacking;
    if (resetOn === undefined) return sofar;
    const count = (sofar.resets.get(key) ?? 0) + (met.get(resetOn) ?? 0);
    const isReset = count >= resetAfter;
    return {
      switches: isReset ? without(sofar.switches, key) : sofar.switches,
      resets: new Map([...sofar.resets, [key, isReset ? count - resetAfter : count]]),
    };
  }, counting);
