import type { Meta, StoryObj } from '@storybook/react-vite';

import type { Formed } from '@abacus/data/schema/group';

import { layoutIn } from '@/engine/groups';
import { GROUP } from '@/testing/group';
import { library } from '@/testing/library';

import { GroupMap } from './GroupMap';

const layoutOf = (change: Partial<Formed> = {}) =>
  layoutIn({ ...GROUP, ...change }, { distance: 10 }, library);

const meta = {
  title: 'Target/GroupMap',
  component: GroupMap,
  args: { layout: layoutOf() },
  // As wide as the target dialog's last step.
  decorators: [
    (Story) => (
      <div style={{ width: 320 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof GroupMap>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Hallway: Story = {};

/** Density targeting takes the enemy with the most others within its radius. */
export const Density: Story = {
  args: {
    layout: layoutOf({ formation: 'packs', targeting: { rule: 'density', radius: 5 } }),
    radius: 5,
  },
};

/** The longest a group gets: 40 in single file. */
export const Longest: Story = {
  args: { layout: layoutOf({ formation: 'single-file', count: 40 }) },
};
