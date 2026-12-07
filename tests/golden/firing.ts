import type { Observed, Tolerance } from '@abacus/data/schema/goldenFixture';
import type { AttackMetrics, Result } from '@abacus/engine';

import type { Comparison } from './comparison';

type Fired = { readonly attack: AttackMetrics; readonly stance: Result['stance'] };

/**
 * How long some shots take: a timed stance combo's swings from its first, round and round, each at
 * its own time (BIBLE §12), or the firing mode's shots at its effective fire rate.
 */
const secondsFor = (shots: number | 'magazine', { attack, stance }: Fired) => {
  const swings = stance?.time === undefined ? [] : stance.swings;
  if (shots !== 'magazine' && swings.length > 0) {
    const each = Array.from({ length: shots }, (_, index) => swings[index % swings.length]);
    return each.reduce((sum, swing) => sum + (swing?.seconds ?? Number.NaN), 0);
  }
  const { effectiveFireRate, shotsPerMagazine } = attack.rates;
  return (shots === 'magazine' ? shotsPerMagazine : shots) / effectiveFireRate;
};

/** The seconds that some shots or swings took, or a whole magazine, against the engine's. */
export const compareFiring = (
  { firing = [] }: Observed,
  fired: Fired,
  { seconds = 0 }: Tolerance,
): readonly Comparison[] =>
  firing.map(({ shots, seconds: observed }) => ({
    what: `seconds for ${shots === 'magazine' ? 'a magazine' : `${String(shots)} shots`}`,
    observed,
    computed: secondsFor(shots, fired),
    tolerance: seconds,
  }));
