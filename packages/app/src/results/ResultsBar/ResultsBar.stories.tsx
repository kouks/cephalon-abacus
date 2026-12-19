import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { groupFight } from '@/testing/groupFight';
import { lancerFight, resultsOf } from '@/testing/results';

import { ResultsBar } from './ResultsBar';

const expected = resultsOf(lancerFight);
const drawn = resultsOf({ ...lancerFight, mode: 'montecarlo', runs: 50 });

const meta = {
  title: 'Results/ResultsBar',
  component: ResultsBar,
  args: { result: expected.result, onShowWarnings: fn(), onShowLeftOut: fn() },
} satisfies Meta<typeof ResultsBar>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Soma Prime at a level 60 Lancer in expected value: one fight, one number each. */
export const Expected: Story = { args: { fight: expected.fight } };

/**
 * The same over 50 Monte Carlo runs: the median run's DPS and time to kill, each on the strip of the
 * middle 80% of the runs, and the share killed.
 */
export const MonteCarlo: Story = { args: drawn };

/** Before the fight has run. */
export const NotFought: Story = {};

/** Monte Carlo, changed since the run: each number waits for Run, on the strip's line. */
export const WaitsForRun: Story = { args: { ...drawn, isFightOutOfDate: true } };

/** A battle group cleared in every run: the time to clear. */
export const GroupCleared: Story = { args: resultsOf(groupFight) };

/** A battle group no run cleared: how many died in the median run. */
export const GroupNotCleared: Story = { args: resultsOf({ ...groupFight, duration: 5 }) };
