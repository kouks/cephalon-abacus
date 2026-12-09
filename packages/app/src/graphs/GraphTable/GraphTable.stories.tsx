import type { Meta, StoryObj } from '@storybook/react-vite';

import { formatStat } from '@/format/numbers';
import { felarx, felarxFight } from '@/testing/fight';
import { eventsOf } from '@/testing/fightGraphs';

import { EVENT_KINDS } from '../events';
import { GraphTable } from './GraphTable';

const meta = {
  title: 'Graphs/GraphTable',
  component: GraphTable,
  args: {
    caption: 'Events',
    columns: ['Event', 'At', 'Until'],
    rows: eventsOf(felarx.fight, felarxFight.killRate).map(({ kind, t, until }) => [
      EVENT_KINDS[kind].one,
      `${formatStat(t)} s`,
      until === undefined ? '—' : `${formatStat(until)} s`,
    ]),
  },
} satisfies Meta<typeof GraphTable>;

export default meta;

/** The Felarx fight's events as a table, folded until opened. */
export const Events: StoryObj<typeof meta> = {};

/** Opened. */
export const Opened: StoryObj<typeof meta> = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Events as a table' }));
  },
};
