import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { GUN_WORDS } from '@/format/attackWords';
import { felarx } from '@/testing/fight';
import { library } from '@/testing/library';
import { barsOf } from '@/sample/bars';

import { PlotFrame } from '../PlotFrame/PlotFrame';
import { BarSeries } from './BarSeries';

const end = felarx.fight.lasted;
const bars = barsOf(felarx.fight, {
  series: ['crits', 'dot'],
  library,
  words: GUN_WORDS,
});

const meta = {
  title: 'Graphs/BarSeries',
  component: BarSeries,
  args: { label: 'Damage', bars, end, onSelect: fn() },
  render: (args) => (
    <PlotFrame end={end} label="Damage">
      <BarSeries {...args} />
    </PlotFrame>
  ),
} satisfies Meta<typeof BarSeries>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Felarx's damage each half second, by crit tier, from `simulate`. */
export const ByCritTier: Story = {};

/** One bar picked. */
export const Picked: Story = { args: { selected: bars[6]?.id ?? '' } };

/** The Damage graph's bars, whose tooltips give the enemy's health as each bar starts (ABA-423). */
export const WithLine: Story = {
  args: {
    bars: barsOf(felarx.fight, { series: ['crits', 'health'], library, words: GUN_WORDS }),
  },
};
