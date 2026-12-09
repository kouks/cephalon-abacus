import { expect, it } from 'vitest';

import { scenarioOf } from '@/testing/scenario';

import { answersTo, withRun } from './answers';
import { DEFAULT_BUILDS } from './builds';

const older = scenarioOf({ weaponId: 'braton' });
const newer = { ...older, seed: 2 };

it('takes only the answers to this scenario, none to an older one', () => {
  const failed = { status: 'failed', message: 'no' } as const;
  const answers = {
    evaluated: { scenario: newer, reply: failed },
    fought: { scenario: older, reply: failed },
    progress: { scenario: older, reply: 120 },
  };
  expect(answersTo(newer, answers)).toEqual({ reply: failed, fight: undefined, done: undefined });
  expect(answersTo(older, answers)).toEqual({ reply: undefined, fight: undefined, done: 120 });
});

it('keeps the run settings the controls wrote, and nothing else of the scenario', () => {
  const shared = withRun(DEFAULT_BUILDS.shared, { ...newer, mode: 'expected', duration: 99 });
  expect(shared).toEqual({ ...DEFAULT_BUILDS.shared, mode: 'expected', seed: 2 });
});
