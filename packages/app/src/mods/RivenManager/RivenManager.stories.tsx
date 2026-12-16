import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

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
    isOpen: true,
    onOpenChange: fn(),
  },
} satisfies Meta<typeof RivenManager>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Every riven kept, by name: hover one, or reach it by the keyboard, and it opens; its bin asks first. */
export const Kept: Story = {};

/** None kept yet: how to keep one, and nothing to export. */
export const NoneYet: Story = { args: { rivens: [] } };
