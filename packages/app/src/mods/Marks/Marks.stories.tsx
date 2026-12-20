import type { Meta, StoryObj } from '@storybook/react-vite';

import { moduleOf } from '@/testing/library';

import { marksOf } from '../cards';
import { ModCard } from '../ModCard/ModCard';
import { Marks } from './Marks';

const meta = {
  title: 'Mods/Marks',
  component: Marks,
  args: { marks: marksOf(5, 3), label: 'Rank 3 of 5', kind: 'arcane' },
} satisfies Meta<typeof Marks>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Its colour is its card's, so it shows on one: a set's dots over the text, a rank's pips at the foot. */
export const OnACard: Story = {
  render: () => (
    <ModCard mod={moduleOf('vigilante-supplies')} rank={3} set={{ equipped: 2, pieces: 6 }} />
  ),
};
