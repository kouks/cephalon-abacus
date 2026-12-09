import type { Meta, StoryObj } from '@storybook/react-vite';

import { libraryNameOf } from '@/testing/breakdowns';
import { felarx } from '@/testing/fight';

import { TickBreakdown } from './TickBreakdown';

const { ticks } = felarx.fight;
const first = ticks[0];
const most = ticks.reduce(
  (top, tick) => (tick.stacks.length > (top?.stacks.length ?? 0) ? tick : top),
  first,
);
if (first === undefined || most === undefined) throw new Error('The Felarx fight has no tick');

const meta = {
  title: 'Breakdown/TickBreakdown',
  component: TickBreakdown,
  args: { title: `${libraryNameOf(first.status)} pulse`, tick: first, nameOf: libraryNameOf },
} satisfies Meta<typeof TickBreakdown>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The Felarx fight's first Bleed tick, from `simulate`. */
export const FirstTick: Story = {};

/** The pulse with the most stacks ticking together. */
export const MostStacks: Story = { args: { tick: most } };
