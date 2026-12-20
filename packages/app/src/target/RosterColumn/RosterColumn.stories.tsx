import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { must } from '@abacus/data/assert';
import type { Formed } from '@abacus/data/schema/group';

import { GROUP } from '@/testing/group';
import { library } from '@/testing/library';
import { lancerFight } from '@/testing/results';

import { formedIn, problemsOf } from '../group';
import { MISSIONS, withMission } from '../missions';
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

const voidCascade = withMission(lancerFight, must(MISSIONS[0], 'A mission'), library);

/** A mission's, each kind tagged where no source gives its share: all but the Thrax Centurion (ABA-105). */
export const FromAMission: Story = {
  args: { scenario: voidCascade, group: must(formedIn(voidCascade), 'A group'), problems: [] },
};
