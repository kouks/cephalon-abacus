import { useSyncExternalStore } from 'react';

import type { Scenario } from '@abacus/data/schema/scenario';

import { withScenario } from '@/combat/combat';
import { numberOrNone } from '@/combat/combatFields';

import { doneOf, fightProgress, type FightProgress } from '../fightProgress';
import type { RunControlsProps } from './RunControls';

/** The engine's own default: 200 runs from seed 1 (`metrics/simulation.ts`). */
const RUNS = 200;
const SEED = 1;
const EXPECTED = 'Expected value runs the fight once, the same each time.';

const STRATEGIES = [
  { id: 'expected', label: 'Expected value' },
  { id: 'montecarlo', label: 'Monte Carlo' },
] as const;

const isMode = (id: string): id is 'expected' | 'montecarlo' =>
  id === 'expected' || id === 'montecarlo';

/** The fight's length, a setting of the run for every weapon, not of combat (ABA-382). */
const lengthField = ({ scenario, onChange }: Pick<RunControlsProps, 'scenario' | 'onChange'>) => ({
  label: 'Fight length',
  isLabelInside: true,
  unit: 'second' as const,
  value: scenario.duration,
  minValue: 1,
  onChange: numberOrNone((duration) => {
    if (duration !== undefined) onChange(withScenario(scenario, { duration }));
  }),
});

/** Without a fight, nothing is ever done. */
const NO_FIGHT = fightProgress();

/** How many runs are done, of all those it counts: none in expected value, or before the first. */
const progressOf = (
  current: ReturnType<FightProgress['get']>,
  scenario: Scenario,
  runs: number,
) => {
  const done = doneOf(current, scenario);
  if (scenario.mode === 'expected' || done === undefined) return undefined;
  return { label: 'Monte Carlo runs', value: done, maxValue: current?.of ?? runs };
};

/**
 * Each control writes the scenario: the fight's length in either strategy, and runs and seed only in
 * Monte Carlo, where they mean something.
 */
export const useRunControls = ({ scenario, onChange, progress = NO_FIGHT }: RunControlsProps) => {
  const current = useSyncExternalStore(progress.subscribe, progress.get);
  const isExpected = scenario.mode === 'expected';
  const runs = scenario.runs ?? RUNS;
  return {
    strategy: {
      label: 'Strategy',
      options: STRATEGIES,
      value: scenario.mode,
      onChange: (id: string) => {
        if (isMode(id)) onChange(withScenario(scenario, { mode: id }));
      },
    },
    length: lengthField({ scenario, onChange }),
    monteCarlo: isExpected
      ? undefined
      : {
          runs: {
            label: 'Runs',
            isLabelInside: true,
            value: runs,
            minValue: 1,
            maxValue: 10_000,
            onChange: (value: number) => onChange(withScenario(scenario, { runs: value })),
          },
          seed: {
            label: 'Seed',
            isLabelInside: true,
            value: scenario.seed ?? SEED,
            minValue: 0,
            onChange: (value: number) => onChange(withScenario(scenario, { seed: value })),
          },
        },
    note: EXPECTED,
    progress: progressOf(current, scenario, runs),
  };
};
