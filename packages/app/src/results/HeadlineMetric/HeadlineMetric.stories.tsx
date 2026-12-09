import type { Meta, StoryObj } from '@storybook/react-vite';

import { HeadlineMetric } from './HeadlineMetric';

const meta = {
  title: 'Results/HeadlineMetric',
  component: HeadlineMetric,
  args: { label: 'Burst DPS', unit: 'damage' },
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

/** Time to kill over many runs: the median, where most runs came out, and how many killed. */
export const Spread: Story = {
  args: {
    label: 'Time to kill',
    value: 8.42,
    unit: 'seconds',
    spread: { p10: 7.9, p90: 9.3 },
    note: '98% kill',
  },
};

/** In a comparison, against build A. */
export const Change: Story = { args: { value: 184_312.6, change: { by: 0.18, baseline: 'A' } } };

/** Not fought yet. */
export const Unknown: Story = {
  args: { label: 'Time to kill', unit: 'seconds', note: 'Not fought yet' },
};
