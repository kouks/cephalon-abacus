import type { Meta, StoryObj } from '@storybook/react-vite';

import { GUN_WORDS } from '@/format/attackWords';
import { dealtTableOf } from '@/sample/dealt';
import { library } from '@/testing/library';
import { felarxExpected, felarxMedianRun } from '@/testing/runs';

import { DealtTable } from './DealtTable';

const tableOf = (split: 'source' | 'tier' | 'type', fight = felarxMedianRun) => {
  const { first, rows, total } = dealtTableOf(fight, library, { split, words: GUN_WORDS });
  return { label: 'What it dealt', first, rows, total };
};

const meta = {
  title: 'Graphs/DealtTable',
  component: DealtTable,
  args: { ...tableOf('source'), defaultExpanded: ['direct'] },
} satisfies Meta<typeof DealtTable>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The Felarx run's damage by source: direct hits open to their damage types, Bleed's ticks shut. */
export const BySource: Story = {};

/** By crit tier, with each tier's hits and its most, as the run drew them. */
export const ByCritTier: Story = { args: tableOf('tier') };

/** By damage type, each marked as the game marks it, and the statuses' ticks. */
export const ByDamageType: Story = { args: tableOf('type') };

/** In expected value a hit is a mix of crit tiers, so a tier has its damage alone. */
export const ExpectedValue: Story = { args: tableOf('tier', felarxExpected) };
