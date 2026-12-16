import type { Player } from '@abacus/data/schema/player';

import type { Combo } from './combo';
import { comboMultiplier } from './combo';
import type { Moment } from './contributions';
import { NO_VARIABLES } from './contributions';
import { startOf } from './totalBuckets';
import type { Collected } from './types';

/**
 * How a build starts: its switches' stacks, at its combo's tier, with the player's armor, shields and
 * energy (BIBLE §13). Blood Rush reads the multiplier less 1.
 */
export const momentOf = (
  collected: Collected,
  combo: Combo | undefined,
  player?: Player,
): Moment => ({
  ...startOf(collected),
  variables: {
    ...NO_VARIABLES,
    comboTier: combo === undefined ? 0 : comboMultiplier(combo.count, combo.most) - 1,
    ...(player === undefined ? {} : { player }),
  },
});
