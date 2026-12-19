import type { Meta, StoryObj } from '@storybook/react-vite';

import { EnemyLane } from './EnemyLane';

const meta = {
  title: 'Graphs/EnemyLane',
  component: EnemyLane,
  args: {
    name: 'Bombard 3',
    role: 'heavy',
    stretches: [{ t: 2.2, until: 6.2 }],
    diedAt: 6.2,
    lasted: 10,
    end: 10,
  },
} satisfies Meta<typeof EnemyLane>;

export default meta;

type Story = StoryObj<typeof meta>;

/** It waits, is the target, and dies. */
export const Target: Story = {};

/** It died of splash: no bar, and its mark is hollow. */
export const Splashed: Story = {
  args: { name: 'Lancer 3', role: 'fodder', isHollow: true, stretches: [] },
};
