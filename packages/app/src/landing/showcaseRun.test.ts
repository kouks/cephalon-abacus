import { expect, it } from 'vitest';

import { simulateNow } from '@/engine/evaluateNow';
import { library } from '@/testing/library';

import { SHOWCASE } from './showcase';
import { showcaseRunOf } from './showcaseRun';

// The engine fights every run on the main thread: with coverage, CI takes over 5 s (ABA-410).
it('keeps the showcase as the engine fights it, so the landing page fights nothing (ABA-398)', async () => {
  const runs = simulateNow(SHOWCASE, library);
  const median = simulateNow({ ...SHOWCASE, run: runs.spread?.picks.median ?? 0 }, library);
  // JSON has no Map: a hit's damage by type goes in as its entries, and `showcase.ts` turns it back.
  const entries = (_: string, value: unknown) => (value instanceof Map ? [...value] : value);
  const kept = `${JSON.stringify(showcaseRunOf(runs, median), entries, 2)}\n`;
  await expect(
    kept,
    'The engine fights the showcase otherwise now: `pnpm showcase:write` writes it again.',
  ).toMatchFileSnapshot('./showcaseRun.json');
}, 20_000);
