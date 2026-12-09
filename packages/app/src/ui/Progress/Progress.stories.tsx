import type { Meta, StoryObj } from '@storybook/react-vite';

import { Progress } from './Progress';

const meta = {
  title: 'Feedback/Progress',
  component: Progress,
  args: { label: 'Monte Carlo runs', maxValue: 200 },
} satisfies Meta<typeof Progress>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Running: Story = { args: { value: 120 } };

export const Done: Story = { args: { value: 200 } };

/** Before the first run ends. */
export const Starting: Story = {};
