import type { Context, Fighting } from './fighting';
import { type Landing, settled } from './settled';
import { statusesSpread } from './statusSpread';

/**
 * A pull's hits and ticks on the enemy it struck, and what follows from it; then the statuses that
 * spread reach the enemies around (BIBLE §18).
 */
export const landed = (context: Context, state: Fighting, landing: Landing) => {
  const { pulled, at, enemy } = landing;
  const own = settled(context, state, landing);
  return statusesSpread(context, own, { from: enemy, hits: pulled.hits, at });
};
