import { expect, it } from 'vitest';

import { simulateNow } from '@/engine/evaluateNow';

import { featuredBuildOf, featuredFightOf } from './featuredRead';
import { FEATURED_LINKS } from './featuredLinks';

// Each link fights its own runs on the main thread, about 45 s for 200, so this is its own project,
// out of `pnpm test`: `pnpm featured:check`, and a CI job of its own (ABA-497).
it('keeps each featured build as the engine fights its link, so the landing page fights nothing (ABA-497)', async () => {
  const fights = await Promise.all(FEATURED_LINKS.map(featuredFightOf));
  const kept = fights.map((fight) =>
    featuredBuildOf(fight, simulateNow(fight.scenario, fight.library)),
  );
  await expect(
    `${JSON.stringify(kept, undefined, 2)}\n`,
    'The engine or the library fights a featured link otherwise now: `pnpm featured:write` writes them again.',
  ).toMatchFileSnapshot('./featured.json');
});
