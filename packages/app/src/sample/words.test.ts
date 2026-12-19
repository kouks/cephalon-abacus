import { expect, it } from 'vitest';

import { felarx } from '@/testing/fight';
import { groupMedianRun, groupWithDead } from '@/testing/groupRuns';

import { runSummaryOf } from './words';

it('says how one enemy’s run ended, and a group’s by its dead (ABA-598)', () => {
  const timeline = { ...groupMedianRun.timeline, group: groupWithDead(16) };
  const run = { ...groupMedianRun, lasted: 10, timeline };
  expect(runSummaryOf(felarx.fight)).toMatch(/^killed in [\d.]+ s · /);
  expect(runSummaryOf({ ...run, timeToKill: 8.42 })).toMatch(/^cleared 18 in 8\.42 s · /);
  expect(runSummaryOf(run, 'Median of 10 runs')).toMatch(
    /^Median of 10 runs · killed 16 of 18 in 10 s · \d+ reloads?$/,
  );
});
