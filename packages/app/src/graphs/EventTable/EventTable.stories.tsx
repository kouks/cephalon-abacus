import type { Meta, StoryObj } from '@storybook/react-vite';
import { userEvent, within } from 'storybook/test';

import { GUN_WORDS } from '@/format/attackWords';
import { logOf } from '@/sample/eventLog';
import { library } from '@/testing/library';
import { felarxMedianRun as fight } from '@/testing/runs';

import { EventTable } from './EventTable';

const log = logOf({ fight, library, words: GUN_WORDS }, { from: 5.5, until: 7.5 });

const meta = {
  title: 'Graphs/EventTable',
  component: EventTable,
  args: {
    label: 'Events in the window',
    rows: log.rows,
    total: { label: 'Direct damage in the window', value: log.direct },
  },
} satisfies Meta<typeof EventTable>;

export default meta;

type Story = StoryObj<typeof meta>;

/** 5.5 to 7.5 s of Felarx's median run: the reload's end, a shot, buffs, a stack running out and Bleed's ticks. */
export const Window: Story = {};

/** The shot opened to its pellets. */
export const ShotOpen: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Shot 7' }));
  },
};

/** Nothing of the kinds shown in the window. */
export const Empty: Story = { args: { rows: [] } };
