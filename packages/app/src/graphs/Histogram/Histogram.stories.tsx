import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { felarxTimes } from '@/testing/runs';

import { Histogram } from './Histogram';

const meta = {
  title: 'Graphs/Histogram',
  component: Histogram,
  args: { label: 'Runs by time to kill', times: felarxTimes, onSelect: fn() },
} satisfies Meta<typeof Histogram>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Felarx's 200 runs at a level 70 Heavy Gunner, from `simulate` with a seed each. */
export const Felarx: Story = {};

/** The slowest run picked. */
export const Picked: Story = {
  args: { selected: felarxTimes.indexOf(Math.max(...felarxTimes)) },
};

/** Ten bins in place of thirty. */
export const FewerBins: Story = { args: { bins: 10 } };
