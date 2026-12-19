import type { Scenario } from '@abacus/data/schema/scenario';

import { felarxFight } from './fight';
import { GROUP } from './group';

/**
 * Felarx at the 18 Grineer of `GROUP` at level 20, over 10 runs: it clears them in about 10 s, so
 * every run does in 15 s, some do in 10 s, and none does in 5 s.
 */
export const groupFight: Scenario = {
  ...felarxFight,
  enemy: { id: 'heavy-gunner-eximus', level: 20, steelPath: false, modifiers: [] },
  group: GROUP,
  // 4 of its 10 runs clear it in 10 s; the median one leaves one enemy standing.
  seed: 423,
  duration: 15,
  runs: 10,
};
