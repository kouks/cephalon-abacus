import type { Meta, StoryObj } from '@storybook/react-vite';

import { felarx } from '@/testing/fight';
import { buffLanesOf } from '@/sample/lanes';

import { UptimeRow } from './UptimeRow';

const [hell, savvy] = buffLanesOf(felarx.fight);

const meta = {
  title: 'Graphs/UptimeRow',
  component: UptimeRow,
  args: {
    label: hell?.label ?? '',
    spans: hell?.spans ?? [],
    notches: hell?.notches ?? [],
    end: felarx.fight.lasted,
  },
} satisfies Meta<typeof UptimeRow>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Galvanized Hell's stacks, earned by kills elsewhere, a notch where one renews them. */
export const GalvanizedHell: Story = {};

/** Galvanized Savvy's. */
export const GalvanizedSavvy: Story = {
  args: { label: savvy?.label ?? '', spans: savvy?.spans ?? [], notches: savvy?.notches ?? [] },
};
