import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { must } from '@abacus/data/assert';

import { GROUP } from '@/testing/group';
import { library } from '@/testing/library';
import { lancerFight, resultsOf } from '@/testing/results';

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

const steelPath = {
  ...lancerFight,
  enemy: { ...lancerFight.enemy, level: 165, steelPath: true, broken: ['shield'] as const },
  aim: { head: 0, body: 1, missBy: 1.5 },
  distance: 35,
};

/** On the Steel Path, its shields broken, and shots that miss. */
export const SteelPath: Story = { args: { scenario: steelPath } };

/** Its stats at its level, once the engine has evaluated it. */
export const WithStats: Story = {
  args: {
    scenario: steelPath,
    enemy: must(resultsOf(steelPath).result.enemy, 'A Lancer has stats'),
  },
};

/** A battle group: its formation's picture, its make-up and its effective health. */
export const BattleGroup: Story = {
  args: { ...WithStats.args, scenario: { ...steelPath, group: GROUP } },
};
