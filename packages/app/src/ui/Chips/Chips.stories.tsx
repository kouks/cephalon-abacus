import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn, userEvent } from 'storybook/test';

import { theme } from '@/theme/Theme.css';

import { Chips, type ChipsProps } from './Chips';

/** Removes the chip, as the screen that uses it would. */
const Stateful = (args: ChipsProps) => {
  const [items, setItems] = useState(args.items);
  const handleRemove = (id: string) => {
    setItems((now) => now.filter((item) => item.id !== id));
    args.onRemove(id);
  };
  return <Chips {...args} items={items} onRemove={handleRemove} />;
};

const meta = {
  title: 'Feedback/Chips',
  component: Chips,
  args: {
    label: 'Buffs',
    onRemove: fn(),
    items: [
      { id: 'roar', label: 'Roar' },
      { id: 'eclipse', label: 'Eclipse (Solar)' },
      { id: 'blessing', label: 'Damage Blessing' },
    ],
  },
  render: (args) => <Stateful {...args} />,
} satisfies Meta<typeof Chips>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Buffs: Story = {};

export const Statuses: Story = {
  args: {
    label: 'Statuses on the enemy',
    items: [
      { id: 'virus', label: 'Viral × 10', color: theme.color.status.virus },
      { id: 'corrosion', label: 'Corrosive × 3', color: theme.color.status.corrosion },
      { id: 'bleed', label: 'Slash × 4', color: theme.color.status.bleed },
    ],
  },
};

export const FocusVisible: Story = {
  play: async () => {
    await userEvent.tab();
  },
};
