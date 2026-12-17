import type { Scenario } from '@abacus/data/schema/scenario';

import { aggregate } from '@/build/aggregate';
import type { Loadout } from '@/build/loadout';
import type { Selection } from '@/build/selectEffects';
import { totalBuckets } from '@/build/totalBuckets';
import type { EnemyState } from '@/timeline/enemyState';
import type { Capped } from '@/timeline/statusRules';

/** What the enemy's caps are worked out from: the library, and the build's modules. */
export type Caps = Pick<Loadout, 'library' | 'collected'>;

/** The enemy carries one set of statuses for every attack, so no attack's tags pick what raises it. */
const EVERY_ATTACK: Selection = { scope: 'direct', attackTags: new Set() };

/** The build's total for each status, of the buckets a status each under a prefix. */
const byStatus = ({ collected, library }: Caps, prefix: string): ReadonlyMap<string, number> =>
  new Map(
    [...totalBuckets(collected, library, { selection: EVERY_ATTACK })]
      .filter(([bucket, total]) => bucket.startsWith(prefix) && total.contributions.length > 0)
      .map(([bucket, total]) => [bucket.slice(prefix.length), aggregate(total, 0)]),
  );

/** The stacks the build adds to each status's most: Bore's +1 Weakened (BIBLE §8, ABA-492). */
const moreOf = (caps: Caps) => byStatus(caps, 'status.most.');

/** The stacks of each status the build keeps on the enemy all fight: Truculence's Viral (ABA-518). */
export const heldOf = (caps: Caps) => byStatus(caps, 'status.held.');

/** The enemy's own caps, and the stacks the build adds to a status's most. */
export const enemyCaps = ({ enemy }: Scenario, loadout: Caps): Capped => {
  const statusCaps = loadout.library.enemies.get(enemy.id)?.statusCaps;
  const more = moreOf(loadout);
  return {
    ...(statusCaps === undefined ? {} : { statusCaps }),
    ...(more.size === 0 ? {} : { more }),
  };
};

/** The caps, with Cold's 4 while the enemy has Overguard left. */
export const withOverguard = (capped: Capped, { left }: Pick<EnemyState, 'left'>): Capped => ({
  ...capped,
  hasOverguard: left.overguard > 0,
});
