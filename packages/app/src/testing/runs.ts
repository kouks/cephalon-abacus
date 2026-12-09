import { simulateNow } from '@/engine/evaluateNow';

import { felarxFight } from './fight';
import { library } from './library';

/**
 * Each of 200 Felarx runs' time to kill, one seed each, as a fight's runs would give them.
 * shortcut: one `simulate` a seed, about 2 s for all; use the engine's own per-run times once
 * ABA-185 gives them.
 */
export const felarxTimes: readonly number[] = Array.from(
  { length: 200 },
  (_, seed) => simulateNow({ ...felarxFight, seed }, library).timeToKill,
).filter((time) => time !== undefined);
