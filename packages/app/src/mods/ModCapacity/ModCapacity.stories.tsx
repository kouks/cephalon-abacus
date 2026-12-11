import type { Meta, StoryObj } from '@storybook/react-vite';

import { weaponOf } from '@/testing/library';
import { at, FORMAED, slotsOf, SOMA } from '@/testing/somaPrime';
import { band } from '@/ui/Band.css';

import { ModCapacity } from './ModCapacity';

const meta = {
  title: 'Mods/ModCapacity',
  component: ModCapacity,
  // The weapon's band's head row, over the mods.
  decorators: [
    (Story) => (
      <div className={band} style={{ padding: '8px 20px' }}>
        <Story />
      </div>
    ),
  ],
  args: {
    weapon: weaponOf('soma-prime'),
    slots: slotsOf(SOMA, FORMAED),
    exilus: { polarity: 'naramon', equipped: at('vigilante-supplies') },
    arcane: { equipped: at('primary-merciless') },
    forma: 6,
  },
} satisfies Meta<typeof ModCapacity>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Soma Prime with six Forma: 47 of 60. */
export const Build: Story = {};

/** The same mods on its own two Madurai slots: over capacity, and said so. */
export const OverCapacity: Story = {
  args: { slots: slotsOf(SOMA, ['madurai', 'madurai']), forma: 0 },
};

/** Two mods that exclude each other: a button lists the problems. */
export const Clash: Story = {
  args: { slots: slotsOf(['serration', 'amalgam-serration'], []) },
};
