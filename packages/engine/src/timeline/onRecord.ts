import type { TickTrace } from '@/trace/hitTrace';

import type { PelletHit } from './pellet';

/** One pellet's hit on one part, and when it landed. */
export type TimedHit = PelletHit & {
  readonly at: number;
  /** It meets no trigger: an explosion's on another enemy, where it meets them once (BIBLE §18). */
  readonly quiet?: true;
  /** In a group, how much of it its enemy's layers lost: the rest is overkill (BIBLE §18). Absent: all. */
  readonly kept?: number;
};

/** The hits and ticks as they land, and the enemy each landed on, by its place among them. */
export type Landed = {
  readonly hits: TimedHit[];
  readonly ticks: TickTrace[];
  readonly hitsOn: number[];
  readonly ticksOn: number[];
};

type Landing = { readonly hits?: readonly TimedHit[]; readonly ticks?: readonly TickTrace[] };

/** Hits and ticks on the fight's record, each on the enemy it landed on. */
export const recordOn = (landed: Landed, enemy: number, { hits = [], ticks = [] }: Landing) => {
  landed.hits.push(...hits);
  landed.hitsOn.push(...hits.map(() => enemy));
  landed.ticks.push(...ticks);
  landed.ticksOn.push(...ticks.map(() => enemy));
};
