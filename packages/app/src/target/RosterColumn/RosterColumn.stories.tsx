import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import type { Formed } from '@abacus/data/schema/group';

import { GROUP } from '@/testing/group';
import { library } from '@/testing/library';
import { lancerFight } from '@/testing/results';

import { problemsOf } from '../group';
import { RosterColumn } from './RosterColumn';

const withRoster = (roster: Formed['roster']) => {
  const group = { ...GROUP, roster };
  return { group, scenario: { ...lancerFight, group }, problems: problemsOf(group, library) };
};

const meta = {
  title: 'Target/RosterColumn',
  component: RosterColumn,
  args: { ...withRoster(GROUP.roster), library, onChange: fn() },
} satisfies Meta<typeof RosterColumn>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A count for the Eximus, and shares of the rest. */
export const CountsAndShares: Story = {};

/** Shares short of 100%, one of which comes to no enemies. */
export const Problems: Story = {
  args: withRoster([
    { id: 'heavy-gunner-eximus', count: 2 },
    { id: 'bombard', share: 0.01 },
    { id: 'lancer', share: 0.7 },
  ]),
};

export const Empty: Story = { args: withRoster([]) };
