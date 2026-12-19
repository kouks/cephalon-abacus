import type { SimulationResult } from '@abacus/engine';

import { type SeriesId, SERIES_IDS } from './layout';

const isGroup = ({ timeline }: SimulationResult) => timeline.group !== undefined;

/** What the run has to draw: a layer the enemy has, and what its hits carry. */
const CHECKS: Partial<Record<SeriesId, (fight: SimulationResult) => boolean>> = {
  reached: isGroup,
  group: isGroup,
  target: isGroup,
  alive: isGroup,
  health: (fight) => !isGroup(fight),
  shield: ({ timeline }) => timeline.layers.shield.some(({ value }) => value > 0),
  overguard: ({ timeline }) => timeline.layers.overguard.some(({ value }) => value > 0),
  // A group's hits land on enemies each with an armor of its own, and don't say which.
  armor: (fight) => !isGroup(fight) && fight.trace.some(({ armor }) => armor !== undefined),
  gauge: ({ trace }) => trace.some(({ incarnon }) => incarnon !== undefined),
  combo: ({ timeline }) => timeline.combo !== undefined,
  tennokai: ({ timeline }) => timeline.tennokai !== undefined,
  magazine: ({ timeline }) => timeline.magazine !== undefined,
};

/** The series this run can draw. */
export const availableOf = (fight: SimulationResult): readonly SeriesId[] =>
  SERIES_IDS.filter((id) => CHECKS[id]?.(fight) ?? true);

const ONE_ONLY: readonly SeriesId[] = ['health', 'armor'];
const GROUP_ONLY: readonly SeriesId[] = ['reached', 'group', 'target', 'alive'];

/** The series of the fight on screen, those it has none of among them, but not the other sort of fight's. */
export const offeredIn = (has: readonly SeriesId[]) => {
  const others = has.includes('alive') ? ONE_ONLY : GROUP_ONLY;
  return SERIES_IDS.filter((id) => !others.includes(id));
};

/** Why a run has nothing of a series to draw. */
const MISSING: Partial<Record<SeriesId, string>> = {
  shield: 'The enemy has no shields',
  overguard: 'The enemy has no Overguard',
  armor: 'The enemy has no armor',
  gauge: 'The weapon has no Incarnon form',
  combo: 'The weapon has no combo counter',
  tennokai: 'The build has no Tennokai, or no heavy attack to take an opportunity',
  magazine: 'The weapon has no magazine, or its shots cost nothing',
};

export const missingOf = (id: SeriesId) => MISSING[id] ?? 'This run has none of it';
