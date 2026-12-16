import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn, userEvent, within } from 'storybook/test';

import { library, weaponOf } from '@/testing/library';
import { felarxRiven } from '@/testing/userRiven';

import { RivenManager } from './RivenManager';

/** Rivens of several weapons, named as their rolls name them. */
const NAMES = [
  'Felarx Critatis',
  'Arca Plasmor Visi-satitis',
  'Phenmor Visicron',
  'Cedo Hexatis',
  'Laetum Visi-saticron',
];

const meta = {
  title: 'Mods/RivenManager',
  component: RivenManager,
  args: {
    rivens: NAMES.map((name, at) => ({ ...felarxRiven, id: `user:riven-${String(at)}`, name })),
    buildsWith: () => ['A · Felarx', 'C · Felarx crit'],
    onDelete: fn(() => Promise.resolve([])),
    onImport: fn(() => Promise.resolve([])),
    exported: fn(() => '{}'),
    traits: library.rivens,
    readText: fn(() => Promise.resolve('')),
    weaponOf: () => weaponOf('felarx'),
    onEdit: fn(() => Promise.resolve([])),
    isOpen: true,
    onOpenChange: fn(),
  },
} satisfies Meta<typeof RivenManager>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Every riven kept, by name: hover one, or reach it by the keyboard, and it opens. */
export const Kept: Story = {};

/** A riven's actions, from its corner: Edit, which opens its form, then Delete, which asks first. */
export const Actions: Story = {
  play: async () => {
    // The manager is a modal, outside the story's canvas.
    const page = within(document.body);
    await userEvent.click(await page.findByRole('button', { name: 'Actions for Felarx Critatis' }));
  },
};

/** None kept yet: how to keep one, and nothing to export. */
export const NoneYet: Story = { args: { rivens: [] } };
