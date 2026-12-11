import { simulateNow } from '@/engine/evaluateNow';
import { SHOWCASE, showcaseShotOf } from '@/landing/showcase';

import { library } from './library';

/** The landing page's fight over its 200 runs, worked out once for every story that draws it. */
export const showcaseRuns = simulateNow(SHOWCASE, library);

/** The median of those runs, fought again in full. */
export const showcaseRun = simulateNow(
  { ...SHOWCASE, run: showcaseRuns.spread?.picks.median ?? 0 },
  library,
);

/** The shot the landing page shows of it. */
export const showcaseShot = showcaseShotOf(showcaseRun, library);
