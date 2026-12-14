import type { Meta, StoryObj } from '@storybook/react-vite';

import { SHOWCASE_RUN } from '../showcase';

import { RunsShowcase } from './RunsShowcase';

const meta = {
  title: 'Landing/RunsShowcase',
  component: RunsShowcase,
  args: { spread: SHOWCASE_RUN.spread },
} satisfies Meta<typeof RunsShowcase>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The showcase fight's runs by time to kill, its median lit. */
export const Default: Story = {};
