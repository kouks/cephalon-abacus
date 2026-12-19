/** What fills an Incarnon gun's gauge, and by how much (BIBLE §14). */
import { aggregate } from '@/build/aggregate';
import { totalIn } from '@/build/stats/moddedStat';

import type { IncarnonSetup, TimedHit } from './fighting';
import { isOwn } from './ownHits';

/**
 * Whether a hit fills the gauge: a pellet on a weak point, or any direct hit, as the weapon says.
 * Extra hits and explosions don't (the wiki's Laetum page), nor does one that misses.
 */
const isDirect = (hit: TimedHit) =>
  isOwn(hit) && hit.built.attack.flags?.includes('isAoE') !== true;

export type Gauge = Extract<IncarnonSetup['charge'], { readonly perHit: number }>;

const fills =
  ({ source }: Gauge) =>
  (hit: TimedHit) =>
    isDirect(hit) && (source === 'directHit' || hit.part.bodyParts.includes('weakPoint'));

/**
 * What a shot's hits add to the gauge, in rounds: its share of each pellet in expected value, each
 * with what its bonuses on a head add (Incarnon Efficiency's +50%, the wiki's Laetum page).
 */
export const chargedBy = (charge: Gauge, hits: readonly TimedHit[]) =>
  hits
    .filter(fills(charge))
    .reduce(
      (sum, { amount, built }) =>
        sum + amount * charge.perHit * aggregate(totalIn(built.totals, 'incarnon.charge'), 1),
      0,
    );
