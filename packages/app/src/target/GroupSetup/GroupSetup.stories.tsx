import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import type { Formed } from '@abacus/data/schema/group';

import { layoutIn } from '@/engine/groups';
import { GROUP } from '@/testing/group';
import { library } from '@/testing/library';
import { lancerFight } from '@/testing/results';

import { GroupSetup } from './GroupSetup';

const DENSE: Formed = { ...GROUP, targeting: { rule: 'density', radius: 5 } };

const meta = {
  title: 'Target/GroupSetup',
  component: GroupSetup,
  args: {
    group: GROUP,
    scenario: { ...lancerFight, group: GROUP },
    library,
    onChange: fn(),
    layout: layoutIn(GROUP, { distance: 10 }, library),
  },
  // As wide as the target dialog's last step.
  decorators: [
    (Story) => (
      <div style={{ width: 320 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof GroupSetup>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Value: Story = {};

/** Density asks for its radius. */
export const Density: Story = {
  args: {
    group: DENSE,
    scenario: { ...lancerFight, group: DENSE },
    layout: layoutIn(DENSE, { distance: 10 }, library),
  },
};

/** The roster doesn't add up yet. */
export const NoLayout: Story = {
  args: { group: { ...GROUP, roster: [] } },
  // Storybook merges args, so the layout is left out here.
  render: ({ group, scenario, library: items, onChange }) => (
    <GroupSetup group={group} scenario={scenario} library={items} onChange={onChange} />
  ),
};
