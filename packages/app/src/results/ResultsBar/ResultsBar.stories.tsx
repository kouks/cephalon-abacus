import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { GUN_WORDS } from '@/format/attackWords';
import { lancerFight, resultsOf } from '@/testing/results';

import { ResultsBar } from './ResultsBar';

const expected = resultsOf(lancerFight);
const drawn = resultsOf({ ...lancerFight, mode: 'montecarlo', runs: 50 });

const meta = {
  title: 'Results/ResultsBar',
  component: ResultsBar,
  args: { words: GUN_WORDS, result: expected.result, onShowWarnings: fn(), onShowLeftOut: fn() },
} satisfies Meta<typeof ResultsBar>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Soma Prime at a level 60 Lancer in expected value: one fight, its time to kill. */
export const Expected: Story = { args: { fight: expected.fight } };

/** The same over 50 Monte Carlo runs: the median time to kill, its spread and the share killed. */
export const MonteCarlo: Story = { args: drawn };

/** Before the fight has run. */
export const NotFought: Story = {};
