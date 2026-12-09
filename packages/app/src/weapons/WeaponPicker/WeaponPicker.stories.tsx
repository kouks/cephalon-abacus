import { cloneAsUser } from '@abacus/data/load/userItems';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn, userEvent } from 'storybook/test';

import { library, weaponOf } from '@/testing/library';

import { WeaponPicker } from './WeaponPicker';

/** The library's weapons, and a Soma Prime of the user's own beside its own. */
const weapons = [...library.weapons.values(), cloneAsUser(weaponOf('soma-prime'))];

const meta = {
  title: 'Weapons/WeaponPicker',
  component: WeaponPicker,
  args: { weapons, onChange: fn() },
} satisfies Meta<typeof WeaponPicker>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Picked: Story = { args: { value: 'soma-prime' } };

/** "soma" finds the library's Soma Prime and the user's, marked "Yours". */
export const ByName: Story = {
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByRole('combobox'), 'soma');
  },
};

/** "shotgun" finds every shotgun, by its class. */
export const ByClass: Story = {
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByRole('combobox'), 'shotgun');
  },
};

export const FocusVisible: Story = {
  play: async () => {
    await userEvent.tab();
  },
};
