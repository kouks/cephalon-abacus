import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { library } from '@/testing/library';

import { WeaponDialog } from './WeaponDialog';

const meta = {
  title: 'Weapons/WeaponDialog',
  component: WeaponDialog,
  args: {
    title: 'Add build',
    weapons: [...library.weapons.values()],
    isOpen: true,
    onOpenChange: fn(),
    onPick: fn(),
  },
} satisfies Meta<typeof WeaponDialog>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A new build: its weapon, then its name, the header reading as its tab will. */
export const AddBuild: Story = { args: { place: 2 } };

/** A build's weapon changed from its menu: Rename names it, so there is no name here. */
export const ChangeWeapon: Story = { args: { title: 'Change weapon' } };
