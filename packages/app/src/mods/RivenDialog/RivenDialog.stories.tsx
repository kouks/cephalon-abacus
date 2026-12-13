import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { library, weaponOf } from '@/testing/library';
import { felarxRiven } from '@/testing/userRiven';

import { RivenDialog } from './RivenDialog';

const meta = {
  title: 'Mods/RivenDialog',
  component: RivenDialog,
  args: {
    weapon: weaponOf('felarx'),
    traits: library.rivens,
    rivens: [felarxRiven],
    isOpen: true,
    onOpenChange: fn(),
    onSave: fn(() => Promise.resolve([])),
    onEquip: fn(() => []),
    onDelete: fn(() => Promise.resolve([])),
    onImport: fn(() => Promise.resolve([])),
    exported: fn(() => '{}'),
  },
} satisfies Meta<typeof RivenDialog>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A riven of the user's for the Felarx kept already, beside the form. */
export const WithARiven: Story = {};

/** None kept for this weapon yet. */
export const NoneYet: Story = { args: { rivens: [] } };
