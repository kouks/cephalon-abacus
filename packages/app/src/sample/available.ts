import type { SimulationResult } from '@abacus/engine';

import { type SeriesId, SERIES_IDS } from './layout';

/** What the run has to draw: a layer the enemy has, and what its hits carry. */
const CHECKS: Partial<Record<SeriesId, (fight: SimulationResult) => boolean>> = {
  shield: ({ timeline }) => timeline.layers.shield.some(({ value }) => value > 0),
  overguard: ({ timeline }) => timeline.layers.overguard.some(({ value }) => value > 0),
  armor: ({ trace }) => trace.some(({ armor }) => armor !== undefined),
  gauge: ({ trace }) => trace.some(({ incarnon }) => incarnon !== undefined),
  combo: ({ trace }) => trace.some(({ combo }) => combo !== undefined),
  buffs: ({ timeline }) => timeline.switches.length > 0,
  debuffs: ({ timeline }) => timeline.statuses.length > 0,
};

/** The series this run can draw. */
export const availableOf = (fight: SimulationResult): readonly SeriesId[] =>
  SERIES_IDS.filter((id) => CHECKS[id]?.(fight) ?? true);
