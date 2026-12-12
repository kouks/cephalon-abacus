import { expect, it } from 'vitest';

import { scenarioOf } from '@/testing/scenario';

import { answersTo, fightPlanOf, withRun } from './answers';
import { DEFAULT_BUILDS } from './builds';

const older = scenarioOf({ weaponId: 'braton' });
const newer = { ...older, seed: 2 };

it('keeps the latest answers, marked out of date while they are to an older scenario', () => {
  const failed = { status: 'failed', message: 'no' } as const;
  const answers = {
    evaluated: { scenario: older, reply: failed },
    fought: { scenario: newer, reply: failed },
    progress: { scenario: older, reply: 120 },
    gained: undefined,
  };
  expect(answersTo(newer, answers)).toEqual({
    reply: failed,
    answered: older,
    isStale: true,
    fight: undefined,
    fightScenario: newer,
    isFightStale: false,
    done: 0,
    gains: new Map(),
  });
  expect(answersTo(older, answers)).toMatchObject({
    isStale: false,
    isFightStale: true,
    done: 120,
  });
});

it('keeps the run settings the controls wrote, and nothing else of the scenario', () => {
  const shared = withRun(DEFAULT_BUILDS.shared, { ...newer, mode: 'expected', duration: 99 });
  expect(shared).toEqual({ ...DEFAULT_BUILDS.shared, mode: 'expected', seed: 2 });
});

it('says what each module adds to burst DPS, from the gains answer alone', () => {
  const build = {
    ...newer.build,
    modules: [{ moduleId: 'serration' }, { moduleId: 'split-chamber' }],
  };
  const scenario = { ...newer, build };
  const answers = {
    evaluated: undefined,
    fought: undefined,
    progress: undefined,
    gained: { scenario, reply: { status: 'gained', burst: 300, bursts: [100, 0] } as const },
  };
  expect(answersTo(newer, answers).gains).toEqual(new Map([['serration', '+200%']]));
});

it('fights every change in expected value, but waits for Run in Monte Carlo once a fight is in', () => {
  const failed = { status: 'failed', message: 'no' } as const;
  const drawn = { ...older, mode: 'montecarlo' as const };
  const next = { ...drawn, seed: 7 };
  const fought = { scenario: drawn, reply: failed };
  const plan = (scenario: typeof older, others: Partial<Parameters<typeof fightPlanOf>[1]> = {}) =>
    fightPlanOf(scenario, { fought, asked: undefined, isKept: false, ...others });
  expect(plan(next)).toEqual({ isComing: false, isAnswered: false, isOutOfDate: true });
  expect(plan(next, { asked: { scenario: next } }).isComing).toBe(true);
  expect(plan(next, { isKept: true }).isComing).toBe(true);
  expect(plan(drawn)).toEqual({ isComing: false, isAnswered: true, isOutOfDate: false });
  // The first fight, one in expected value, and a switch to Monte Carlo come of themselves.
  expect(plan(next, { fought: undefined })).toMatchObject({ isComing: true, isOutOfDate: false });
  expect(plan({ ...next, mode: 'expected' }).isComing).toBe(true);
  expect(plan(next, { fought: { scenario: older, reply: failed } }).isComing).toBe(true);
});
