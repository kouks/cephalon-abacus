import type { Meta, StoryObj } from '@storybook/react-vite';

import { TimeAxis } from './TimeAxis';

const meta = {
  title: 'Graphs/TimeAxis',
  component: TimeAxis,
  args: { end: 11.37 },
} satisfies Meta<typeof TimeAxis>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Six steps over an 11.4 s fight. */
export const SixSteps: Story = {};

/** Three steps, for a phone. */
export const ThreeSteps: Story = { args: { steps: 3 } };
