import type { Meta, StoryObj } from '@storybook/react-vite';

import { felarx } from '@/testing/fight';
import { sourcesOf } from '@/testing/fightSources';

import { ShareBar } from './ShareBar';

const meta = {
  title: 'Graphs/ShareBar',
  component: ShareBar,
  args: {
    label: 'Damage by source',
    column: 'Source',
    valueColumn: 'Damage',
    shares: sourcesOf(felarx.fight),
  },
} satisfies Meta<typeof ShareBar>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The Felarx fight's damage: its direct hits, then each status's ticks. */
export const BySource: Story = {};

/** One source alone. */
export const OneSource: Story = {
  args: { shares: sourcesOf(felarx.fight).slice(0, 1) },
};
