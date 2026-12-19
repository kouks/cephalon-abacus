import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { clemDps, felarxDps, felarxTimes } from '@/testing/runs';

import { Histogram } from './Histogram';

const meta = {
  title: 'Graphs/Histogram',
  component: Histogram,
  args: {
    label: 'Runs by time to kill, fastest first',
    values: felarxTimes,
    unit: 'seconds',
    dps: felarxDps,
    onSelect: fn(),
  },
} satisfies Meta<typeof Histogram>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Felarx's 200 runs at a level 70 Heavy Gunner by time to kill, each mark with its run's DPS. */
export const Felarx: Story = {};

/** The slowest run picked, lit and named. */
export const Picked: Story = {
  args: {
    selected: felarxTimes.indexOf(Math.max(...felarxTimes)),
    selectedLabel: 'Slowest',
  },
};

/** Runs Clem outlives, by DPS, the most first. */
export const ByDps: Story = {
  args: { label: 'Runs by DPS, best first', values: clemDps, unit: 'dps', selected: 0 },
};

/** Ten bins in place of twenty-four. */
export const FewerBins: Story = { args: { bins: 10 } };

/** Four runs that never cleared a group, outlined apart from the rest. */
export const NotCleared: Story = {
  args: { rest: { label: '4 not cleared', count: 4, onSelect: fn() } },
};
