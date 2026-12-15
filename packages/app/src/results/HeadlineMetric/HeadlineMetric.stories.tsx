import type { Meta, StoryObj } from '@storybook/react-vite';
import { userEvent } from 'storybook/test';

import { HeadlineMetric } from './HeadlineMetric';

const meta = {
  title: 'Results/HeadlineMetric',
  component: HeadlineMetric,
  args: { label: 'DPS', unit: 'damage' },
  render: (args) => (
    <dl>
      <HeadlineMetric {...args} />
    </dl>
  ),
} satisfies Meta<typeof HeadlineMetric>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A number on its own. */
export const Plain: Story = { args: { value: 184_312.6 } };

const drawn = { value: 72_384_474, spread: { p10: 70_506_040, p90: 77_274_224, runs: 200 } };

/** DPS over many runs: the median run's, on the strip of where the middle 80% came out. */
export const Strip: Story = { args: drawn };

/** Time to kill over many runs: the median, its strip, and how many killed after it. */
export const Spread: Story = {
  args: {
    label: 'Time to kill',
    value: 8.42,
    unit: 'seconds',
    spread: { p10: 7.9, p90: 9.3, runs: 200 },
    note: '98% kill',
  },
};

/** Its tooltip drawn open: the strip's ends in full. */
export const StripOpen: Story = {
  args: drawn,
  play: async () => {
    await userEvent.tab();
  },
};

/** In a comparison, against build A. */
export const Change: Story = { args: { value: 184_312.6, change: { by: 0.18, baseline: 'A' } } };

/** Not fought yet. */
export const Unknown: Story = {
  args: { label: 'Time to kill', unit: 'seconds', note: 'Not fought yet' },
};

/** Monte Carlo, changed since the run: a dash, and why on the strip's line. */
export const WaitsForRun: Story = { args: { note: 'Waits for Run' } };
