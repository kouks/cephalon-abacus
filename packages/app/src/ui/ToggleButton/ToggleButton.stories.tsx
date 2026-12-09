import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn, userEvent } from 'storybook/test';

import { ToggleButton, type ToggleButtonProps } from './ToggleButton';

/** Keeps what was picked, as the screen that uses it would. */
const Stateful = (args: ToggleButtonProps) => {
  const [isSelected, setValue] = useState(args.isSelected);
  const handleChange = (next: boolean) => {
    setValue(next);
    args.onChange(next);
  };
  return <ToggleButton {...args} isSelected={isSelected} onChange={handleChange} />;
};

const meta = {
  title: 'Controls/ToggleButton',
  component: ToggleButton,
  args: { children: 'Steel Path', isSelected: true, onChange: fn() },
  render: (args) => <Stateful {...args} />,
} satisfies Meta<typeof ToggleButton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const On: Story = {};

export const Off: Story = { args: { isSelected: false } };

export const FocusVisible: Story = {
  play: async () => {
    await userEvent.tab();
  },
};

export const Disabled: Story = {
  args: { isSelected: false, disabledReason: 'The Steel Path starts at level 100' },
  play: async () => {
    await userEvent.tab();
  },
};
