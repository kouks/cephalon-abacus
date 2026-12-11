import type { Meta, StoryObj } from '@storybook/react-vite';

import { rowsOf } from '@/sample/rows';
import { felarx } from '@/testing/fight';
import { library } from '@/testing/library';

import { TimelineView } from './TimelineView';

const { fight } = felarx;

const meta = {
  title: 'Shell/TimelineView',
  component: TimelineView,
  args: { rows: rowsOf(fight, ['buffs', 'debuffs'], library), lasted: fight.lasted },
} satisfies Meta<typeof TimelineView>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The Felarx fight's Galvanized stacks and the statuses on the enemy, until ABA-267's timeline. */
export const Default: Story = {};

/** The same in a window of 2 s. */
export const Windowed: Story = { args: { window: { from: 2, until: 4 } } };

/** Nothing earned stacks, and no status was on the enemy. */
export const Empty: Story = { args: { rows: [] } };
