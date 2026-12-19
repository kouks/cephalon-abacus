import { must } from '@abacus/data/assert';

import { comparedFight, SIX_PICKS } from './comparison';

/** The five of the six compared builds the engine fought, over 20 Monte Carlo runs each. */
export const fiveFights = SIX_PICKS.slice(0, 5).map((pick, index) =>
  comparedFight(pick, index, { mode: 'montecarlo' }),
);

/** The first three in expected value: one fight each, the same every time. */
export const threeExpected = SIX_PICKS.slice(0, 3).map((pick, index) =>
  comparedFight(pick, index, { mode: 'expected' }),
);

/** Two builds alike, the first pick and the last, which has its mods: their lines end as one. */
export const twoAlike = [must(SIX_PICKS[0], 'A'), must(SIX_PICKS[5], 'Broken')].map((pick, index) =>
  comparedFight(pick, index, { mode: 'expected' }),
);
