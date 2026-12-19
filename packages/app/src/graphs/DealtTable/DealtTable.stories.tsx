import type { Meta, StoryObj } from '@storybook/react-vite';

import { GUN_WORDS } from '@/format/attackWords';
import { dealtTableOf } from '@/sample/dealt';
import type { Split } from '@/sample/dealtLines';
import { groupMedianRun } from '@/testing/groupRuns';
import { library } from '@/testing/library';
import { felarxExpected, felarxMedianRun } from '@/testing/runs';

import { DealtTable } from './DealtTable';

const tableOf = (split: Split, fight = felarxMedianRun) => {
  const { words, ...table } = dealtTableOf(fight, library, { split, words: GUN_WORDS });
  return { label: `What it dealt. ${words}`, ...table };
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

/** A group's damage by whom it reached: the target, and the others by splash, each with how many (ABA-600). */
export const TargetAndSplash: Story = {
  args: { ...tableOf('reached', groupMedianRun), defaultExpanded: ['asTarget', 'splash'] },
};

/** A group's damage by enemy, each marked by its role, hollow where it was never the target. */
export const ByEnemy: Story = { args: tableOf('enemy', groupMedianRun) };
