import type { Meta, StoryObj } from '@storybook/react-vite';

import { moduleOf } from '@/testing/library';

import { ArcaneRow } from './ArcaneRow';

const meta = {
  title: 'Mods/ArcaneRow',
  component: ArcaneRow,
  args: { mod: moduleOf('primary-merciless'), rank: 5 },
  decorators: [
    (Story) => (
      <div style={{ display: 'flex', maxWidth: 360 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ArcaneRow>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const BelowMaxRank: Story = { args: { rank: 2 } };

/** A long text, and nothing that sets it off. */
export const LongText: Story = { args: { mod: moduleOf('primary-debilitate') } };

/** The one with no amount in its hexagon. */
export const NoAmount: Story = { args: { mod: moduleOf('primary-plated-round') } };
