import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { RankStep } from './RankStep';

const meta = {
  title: 'Mods/RankStep',
  component: RankStep,
  args: { name: 'Serration', rank: 7, max: 10, onChange: fn() },
  // It sits in a card's foot, which places it.
  decorators: [
    (Story) => (
      <div style={{ position: 'relative', width: 152, height: 40 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof RankStep>;

export default meta;

type Story = StoryObj<typeof meta>;

export const BelowMax: Story = {};

/** At its max: no raise, a gap in its place. */
export const AtMax: Story = { args: { rank: 10 } };

export const AtZero: Story = { args: { rank: 0 } };
