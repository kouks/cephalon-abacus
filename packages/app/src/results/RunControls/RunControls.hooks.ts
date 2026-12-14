import { useSyncExternalStore } from 'react';

import { withScenario } from '@/combat/combat';

import { doneOf, fightProgress } from '../fightProgress';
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

/** Without a fight, nothing is ever done. */
const NO_FIGHT = fightProgress();

/** Each control writes the scenario; runs and seed only in Monte Carlo, where they mean something. */
export const useRunControls = ({ scenario, onChange, progress = NO_FIGHT }: RunControlsProps) => {
  const done = doneOf(useSyncExternalStore(progress.subscribe, progress.get), scenario);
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
    progress:
      isExpected || done === undefined
        ? undefined
        : { label: 'Monte Carlo runs', value: done, maxValue: runs },
  };
};
