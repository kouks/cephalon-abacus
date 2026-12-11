import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { felarx } from '@/testing/fight';
import { HIT_COLUMNS, hitRowsOf } from '@/testing/fightTables';

import { FightTable } from './FightTable';

const { fight } = felarx;
const hits = hitRowsOf(fight);

const meta = {
  title: 'Graphs/FightTable',
  component: FightTable,
  args: { label: 'Hits', columns: HIT_COLUMNS, rows: hits, onSelect: fn() },
} satisfies Meta<typeof FightTable>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The Felarx fight's traced hits: each shot's pellets, each extra hit and each pulse of ticks. */
export const Hits: Story = {};

/** A row picked. */
export const Picked: Story = { args: { selected: hits[4]?.id ?? '' } };
