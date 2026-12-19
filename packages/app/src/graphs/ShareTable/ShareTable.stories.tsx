import type { Meta, StoryObj } from '@storybook/react-vite';

import { formatShare } from '@/format/numbers';
import { felarx } from '@/testing/fight';
import { sourcesOf } from '@/testing/fightSources';

import { ShareTable } from './ShareTable';

const sources = sourcesOf(felarx.fight);
const total = sources.reduce((sum, { value }) => sum + value, 0);
const shares = sources.map((share) => ({ ...share, value: share.value / total }));

const meta = {
  title: 'Graphs/ShareTable',
  component: ShareTable,
  args: {
    label: 'Damage by source',
    columns: ['Source', 'All runs', 'Run 57'],
    rows: shares.map(({ id, label, value, color, isHatched }) => ({
      id,
      label,
      ...(isHatched === true ? {} : { color }),
      values: [formatShare(value), formatShare(value)],
    })),
    hasRun: true,
    bar: shares,
  },
} satisfies Meta<typeof ShareTable>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The Felarx fight's damage by source, all runs beside the run picked, a swatch or a status's mark. */
export const BySource: Story = {};

/** One value a row, as in expected value, and no bar. */
export const OneColumn: Story = {
  args: {
    columns: ['Source', 'Share'],
    hasRun: false,
    rows: shares.map(({ id, label, value }) => ({ id, label, values: [formatShare(value)] })),
    bar: [],
  },
};

/** A group's kinds, each with its role's mark in place of a swatch. */
export const ByKind: Story = {
  args: {
    label: 'Kills by kind',
    columns: ['Kind', 'Killed', 'Time to kill', 'Run 62'],
    rows: [
      {
        id: 'eximus',
        label: 'Kuva Heavy Gunner Eximus',
        role: 'eximus',
        values: ['2 of 2', '6.6 s', '6.5 s'],
      },
      { id: 'lancer', label: 'Kuva Lancer', role: 'fodder', values: ['6.8 of 7', '0.6 s', '—'] },
    ],
    bar: [],
  },
};
