import type { Meta, StoryObj } from '@storybook/react-vite';
import { userEvent } from 'storybook/test';

import { ComboBox } from './ComboBox';

const meta = {
  title: 'Controls/ComboBox',
  component: ComboBox,
  args: {
    label: 'Weapon',
    placeholder: 'Find a weapon',
    options: [
      { id: 'soma-prime', label: 'Soma Prime', section: 'Primary', badge: 'Rifle' },
      { id: 'hek', label: 'Hek', section: 'Primary', badge: 'Shotgun' },
      { id: 'vectis-prime', label: 'Vectis Prime', section: 'Primary', badge: 'Sniper' },
      { id: 'lex-prime', label: 'Lex Prime', section: 'Secondary', badge: 'Pistol' },
      { id: 'gram-prime', label: 'Gram Prime', section: 'Melee', badge: 'Heavy blade' },
    ],
  },
} satisfies Meta<typeof ComboBox>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Picked: Story = { args: { defaultValue: 'soma-prime' } };

export const FocusVisible: Story = {
  play: async () => {
    await userEvent.tab();
  },
};

/** Typed in: the list keeps the options that match, under their sections. */
export const Filtered: Story = {
  play: async () => {
    await userEvent.tab();
    await userEvent.keyboard('prime');
  },
};

export const Invalid: Story = { args: { errorMessage: 'Pick a weapon to see its damage' } };

export const Disabled: Story = {
  args: { disabledReason: 'Exalted weapons come with their ability' },
};
