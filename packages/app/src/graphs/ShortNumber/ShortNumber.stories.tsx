import type { Meta, StoryObj } from '@storybook/react-vite';

import { ShortNumber } from './ShortNumber';

const meta = {
  title: 'Graphs/ShortNumber',
  component: ShortNumber,
  args: { children: '2.686B' },
} satisfies Meta<typeof ShortNumber>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Billions: Story = {};

export const Thousands: Story = { args: { children: '58K' } };

/** Below a million a legend's number is whole, with nothing to mute. */
export const Whole: Story = { args: { children: '471,010' } };

/** In words, each magnitude muted where it stands. */
export const InWords: Story = { args: { children: '12.35M direct, 58K DoT' } };
