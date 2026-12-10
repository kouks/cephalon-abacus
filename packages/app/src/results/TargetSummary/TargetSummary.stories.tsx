import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { library } from '@/testing/library';
import { lancerFight } from '@/testing/results';

import { TargetSummary } from './TargetSummary';

const meta = {
  title: 'Results/TargetSummary',
  component: TargetSummary,
  args: { scenario: lancerFight, library, onChange: fn(), onTargetChange: fn() },
} satisfies Meta<typeof TargetSummary>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A Lancer with Viral on it, shot in the head 60% of the time. */
export const Lancer: Story = {};

/** On the Steel Path, its shields broken, and shots that miss. */
export const SteelPath: Story = {
  args: {
    scenario: {
      ...lancerFight,
      enemy: { ...lancerFight.enemy, level: 165, steelPath: true, broken: ['shield'] },
      aim: { head: 0, body: 1, missBy: 1.5 },
      distance: 35,
    },
  },
};
