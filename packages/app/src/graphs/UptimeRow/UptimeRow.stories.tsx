import type { Meta, StoryObj } from '@storybook/react-vite';

import { felarx } from '@/testing/fight';
import { library } from '@/testing/library';
import { rowsOf } from '@/sample/rows';

import { UptimeRow } from './UptimeRow';

const [hell, savvy] = rowsOf(felarx.fight, ['buffs'], library);

const meta = {
  title: 'Graphs/UptimeRow',
  component: UptimeRow,
  args: { label: hell?.label ?? '', spans: hell?.spans ?? [], end: felarx.fight.lasted },
} satisfies Meta<typeof UptimeRow>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Galvanized Hell's stacks, earned by kills elsewhere. */
export const GalvanizedHell: Story = {};

/** Galvanized Savvy's. */
export const GalvanizedSavvy: Story = {
  args: { label: savvy?.label ?? '', spans: savvy?.spans ?? [] },
};
