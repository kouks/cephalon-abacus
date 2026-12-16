import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { library, weaponOf } from '@/testing/library';

import { RivenDialog } from './RivenDialog';

const meta = {
  title: 'Mods/RivenDialog',
  component: RivenDialog,
  args: {
    weapon: weaponOf('felarx'),
    traits: library.rivens,
    isOpen: true,
    onOpenChange: fn(),
    onSave: fn(() => Promise.resolve([])),
    onAllRivens: fn(),
    readText: fn(() => Promise.resolve('+136.7% Multishot\n+110.1% Toxin\n-88.7% Critical Chance')),
  },
} satisfies Meta<typeof RivenDialog>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A fresh form, its card bare till its stats make a riven; All rivens opens the manager. */
export const Blank: Story = {};
