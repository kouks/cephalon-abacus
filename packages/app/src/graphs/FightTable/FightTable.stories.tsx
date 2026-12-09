import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn } from 'storybook/test';

import { felarx, felarxFight } from '@/testing/fight';
import {
  BUFF_COLUMNS,
  buffRowsOf,
  DEBUFF_COLUMNS,
  debuffRowsOf,
  EVENT_COLUMNS,
  eventRowsOf,
} from '@/testing/fightLists';
import { HIT_COLUMNS, hitRowsOf, SOURCE_COLUMNS, sourceRowsOf } from '@/testing/fightTables';
import { Tabs } from '@/ui/Tabs/Tabs';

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

/** The tables under the sample run, each a tab, all the same table. */
const Tables = () => {
  const [selected, setSelected] = useState<string>();
  const table = (
    id: string,
    label: string,
    props: Pick<Parameters<typeof FightTable>[0], 'columns' | 'rows'>,
  ) => ({
    id,
    label,
    content: (
      <FightTable
        label={label}
        {...props}
        {...(selected !== undefined && { selected })}
        onSelect={setSelected}
      />
    ),
  });
  return (
    <Tabs
      label="Tables"
      tabs={[
        table('hits', 'Hits', { columns: HIT_COLUMNS, rows: hits }),
        table('sources', 'Sources', { columns: SOURCE_COLUMNS, rows: sourceRowsOf(fight) }),
        table('buffs', 'Buffs', { columns: BUFF_COLUMNS, rows: buffRowsOf(fight) }),
        table('debuffs', 'Debuffs', { columns: DEBUFF_COLUMNS, rows: debuffRowsOf(fight) }),
        table('events', 'Events', {
          columns: EVENT_COLUMNS,
          rows: eventRowsOf(fight, felarxFight.killRate ?? 0),
        }),
      ]}
    />
  );
};

export const AsTabs: Story = { render: () => <Tables /> };
