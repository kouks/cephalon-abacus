import type { Meta, StoryObj } from '@storybook/react-vite';
import { userEvent } from 'storybook/test';

import { Select } from './Select';

const meta = {
  title: 'Controls/Select',
  component: Select,
  args: {
    label: 'Attack',
    options: [
      { id: 'auto', label: 'Auto', section: 'Firing mode' },
      { id: 'burst', label: 'Burst', section: 'Firing mode', badge: 'Alt fire' },
      { id: 'grenade', label: 'Grenade', section: 'Explosion', badge: 'Radial' },
    ],
  },
} satisfies Meta<typeof Select>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { defaultValue: 'auto' } };

export const Placeholder: Story = { args: { placeholder: 'Pick an attack' } };

export const FocusVisible: Story = {
  args: { defaultValue: 'auto' },
  play: async () => {
    await userEvent.tab();
  },
};

/** Opened from the keyboard, with sections and badges. */
export const Open: Story = {
  args: { defaultValue: 'auto' },
  play: async () => {
    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}');
  },
};

export const Invalid: Story = { args: { errorMessage: 'This weapon has no grenade' } };

export const Disabled: Story = {
  args: { defaultValue: 'auto', disabledReason: 'Soma Prime has one attack' },
};
