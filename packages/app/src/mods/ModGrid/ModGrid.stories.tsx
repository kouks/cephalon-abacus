import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { weaponOf } from '@/testing/library';
import { at, FORMAED, slotsOf, SOMA } from '@/testing/somaPrime';

import { ModGrid } from './ModGrid';

const meta = {
  title: 'Mods/ModGrid',
  component: ModGrid,
  args: {
    weapon: weaponOf('soma-prime'),
    slots: slotsOf(SOMA, FORMAED),
    exilus: {
      polarity: 'naramon',
      equipped: { ...at('vigilante-supplies'), set: { equipped: 1, pieces: 6 } },
    },
    arcane: { equipped: at('primary-merciless') },
    onPress: fn(),
    onDrop: fn(),
    onRemove: fn(),
    onMove: fn(),
    onRank: fn(),
  },
} satisfies Meta<typeof ModGrid>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Soma Prime with six Forma. */
export const Build: Story = {};

export const Clash: Story = {
  args: {
    slots: slotsOf(['serration', 'amalgam-serration', 'point-strike', 'critical-delay'], []),
  },
};
