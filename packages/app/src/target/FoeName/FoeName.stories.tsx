import type { Meta, StoryObj } from '@storybook/react-vite';

import { FoeName } from './FoeName';

const meta = {
  title: 'Target/FoeName',
  component: FoeName,
  args: { name: 'Kuva Heavy Gunner 2', role: 'heavy' },
} satisfies Meta<typeof FoeName>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Targeted: Story = {};

/** It died of splash alone. */
export const NeverTheTarget: Story = {
  args: { name: 'Kuva Lancer 6', role: 'fodder', isHollow: true },
};
