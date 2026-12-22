import type { Meta, StoryObj } from '@storybook/react-vite';

import { must } from '@abacus/data/assert';

import { FEATURED } from '@/testing/featured';

import { GuideBuild } from './GuideBuild';

const meta = {
  title: 'Guides/GuideBuild',
  component: GuideBuild,
  args: { build: must(FEATURED[0], 'No featured build') },
} satisfies Meta<typeof GuideBuild>;

export default meta;

type Story = StoryObj<typeof meta>;

/** One enemy: its time to kill. */
export const OneEnemy: Story = {};

/** A battle group: its time to clear. */
export const Group: Story = { args: { build: must(FEATURED[2], 'No group build') } };
