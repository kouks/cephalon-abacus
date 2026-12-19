import type { SimulationResult } from '@abacus/engine';

import { formatSeconds } from '@/format/numbers';
import { inRosterOrder } from '@/target/group';

import type { On } from './columnConditions';

/** A kind of a battle group, and how long one took to kill: the median, "0.62 s", or none as the target. */
export type KindTime = { readonly id: string; readonly name: string; readonly time?: string };

/** Each kind's time to kill in a build's fight, over every run in Monte Carlo (ABA-577). */
export const kindTimesOf = ({ summary }: SimulationResult, { scenario, library }: On) =>
  summary.group &&
  inRosterOrder(summary.group.kinds, scenario).map(({ id, timeToKill }): KindTime => ({
    id,
    name: library.enemies.get(id)?.name ?? id,
    ...(timeToKill !== undefined && { time: formatSeconds(timeToKill) }),
  }));
