import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { felarxFight } from '@/testing/fight';
import { library } from '@/testing/library';
import { clemRuns, felarxExpected, felarxRuns } from '@/testing/runs';

import { RunsSection } from './RunsSection';

const meta = {
  title: 'Shell/RunsSection',
  component: RunsSection,
  args: { library, scenario: felarxFight, onPick: fn() },
} satisfies Meta<typeof RunsSection>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Felarx at a level 70 Heavy Gunner over 200 Monte Carlo runs, the median run picked. */
export const MonteCarlo: Story = { args: { fight: felarxRuns } };

/** The same fight in expected value: single numbers, no histogram and no run to pick. */
export const ExpectedValue: Story = {
  args: { scenario: { ...felarxFight, mode: 'expected' }, fight: felarxExpected },
};

/** Clem outlives every run, so there are no times to kill to draw. */
export const NoKills: Story = {
  args: { scenario: { ...felarxFight, duration: 5 }, fight: clemRuns },
};

/** The last runs kept, tagged Updating, while the engine works on a change. */
export const OutOfDate: Story = { args: { fight: felarxRuns, isStale: true } };

/** Before the first fight comes. */
export const Working: Story = {};
