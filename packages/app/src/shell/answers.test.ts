import { expect, it } from 'vitest';

import { evaluateNow } from '@/engine/evaluateNow';
import { library } from '@/testing/library';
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
    gained: { scenario: newer, reply: { status: 'gained', bursts: [10] } as const },
  };
  expect(answersTo(newer, answers)).toEqual({
    reply: failed,
    fight: undefined,
    done: undefined,
    gains: new Map(),
  });
  expect(answersTo(older, answers)).toEqual({
    reply: undefined,
    fight: undefined,
    done: 120,
    gains: new Map(),
  });
});

it('keeps the run settings the controls wrote, and nothing else of the scenario', () => {
  const shared = withRun(DEFAULT_BUILDS.shared, { ...newer, mode: 'expected', duration: 99 });
  expect(shared).toEqual({ ...DEFAULT_BUILDS.shared, mode: 'expected', seed: 2 });
});

it('says what each module adds to burst DPS once the build and its gains are both answered', () => {
  const build = {
    ...newer.build,
    modules: [{ moduleId: 'serration' }, { moduleId: 'split-chamber' }],
  };
  const scenario = { ...newer, build };
  const result = evaluateNow(scenario, library);
  const answers = {
    evaluated: { scenario, reply: { status: 'evaluated', result } as const },
    fought: undefined,
    progress: undefined,
    gained: { scenario, reply: { status: 'gained', bursts: [result.burstDps / 3, 0] } as const },
  };
  expect(answersTo(scenario, answers).gains).toEqual(new Map([['serration', '+200%']]));
});
