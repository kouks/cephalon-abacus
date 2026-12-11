import type { Meta, StoryObj } from '@storybook/react-vite';

import { showcaseRuns } from '@/testing/showcase';

import { RunsShowcase } from './RunsShowcase';

const meta = {
  title: 'Landing/RunsShowcase',
  component: RunsShowcase,
  args: { runs: showcaseRuns },
} satisfies Meta<typeof RunsShowcase>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The showcase fight's 200 runs by time to kill, its median lit. */
export const Default: Story = {};

/** While the Worker fights them. */
export const Waiting: Story = { args: { runs: undefined } };
