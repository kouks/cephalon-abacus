import { expect, it } from 'vitest';

import type { Scenario } from '@abacus/data/schema/scenario';

import { simulateNow } from '@/engine/evaluateNow';
import { formatMetric } from '@/format/numbers';
import { groupFight } from '@/testing/groupFight';
import { library } from '@/testing/library';

import { killTimeOf } from './killTime';
import { metricsOf } from './results';

const fought = (change: Partial<Scenario>) => simulateNow({ ...groupFight, ...change }, library);

it('gives the time to clear a battle group, the middle 80% of its runs and the share that cleared', () => {
  const { spread } = fought({});
  const { p10, median, p90 } = spread?.timeToKill ?? {};
  expect(median).toBeGreaterThan(5);
  expect(killTimeOf(fought({}))).toEqual({
    label: 'Time to clear',
    unit: 'seconds',
    value: median,
    note: '100% cleared',
    spread: { p10, p90, runs: 10 },
  });
});

it('gives how many the median run killed where most runs didn’t clear', () => {
  const some = killTimeOf(fought({ duration: 10 }));
  expect(some).toEqual({
    label: 'Time to clear',
    unit: 'killed',
    value: 17,
    of: 18,
    note: '40% cleared',
    spread: { p10: 16, p90: 18, runs: 10 },
  });
  expect(formatMetric(some)).toBe('17 of 18 killed');
  expect(killTimeOf(fought({ duration: 5 }))).toMatchObject({
    unit: 'killed',
    note: 'None cleared in 5 s',
  });
});

it('gives one fight’s time, or its dead, in expected value', () => {
  const cleared = fought({ mode: 'expected' });
  expect(killTimeOf(cleared)).toEqual({
    label: 'Time to clear',
    unit: 'seconds',
    value: cleared.timeToKill,
  });
  const short = fought({ mode: 'expected', duration: 3 });
  const died = short.timeline.group?.kinds.reduce((sum, kind) => sum + kind.died, 0);
  expect(died).toBeGreaterThan(0);
  expect(killTimeOf(short)).toEqual({
    label: 'Time to clear',
    unit: 'killed',
    value: died,
    of: 18,
    note: 'Not cleared in 3 s',
  });
});

it('names the time to clear before a battle group’s fight too', () => {
  expect(metricsOf({ isGroup: true }).map(({ label }) => label)).toEqual([
    'DPS',
    'DoT DPS',
    'Time to clear',
  ]);
});
