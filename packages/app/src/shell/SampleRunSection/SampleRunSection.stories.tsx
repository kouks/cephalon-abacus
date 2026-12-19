import type { Meta, StoryObj } from '@storybook/react-vite';

import { GUN_WORDS, MELEE_WORDS } from '@/format/attackWords';
import { felarx, gram } from '@/testing/fight';
import { groupMedianRun } from '@/testing/groupRuns';
import { library } from '@/testing/library';
import { felarxExpected } from '@/testing/runs';
import { memoryStorage } from '@/testing/storage';

import { SampleRunSection } from './SampleRunSection';

const meta = {
  title: 'Shell/SampleRunSection',
  component: SampleRunSection,
  args: { words: GUN_WORDS, library, weapon: 'Felarx', title: 'Run 1', pick: 'Median' },
  // A storage of its own each time, so a layout changed in one story stays out of the next.
  render: (args) => <SampleRunSection {...args} storage={memoryStorage()} />,
} satisfies Meta<typeof SampleRunSection>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Felarx at a level 70 Heavy Gunner: the default graphs, its Incarnon form and the kill. */
export const Median: Story = { args: { fight: felarx.fight } };

/** The same fight in expected value, its stacks and hits as likely as each. */
export const ExpectedValue: Story = {
  args: { title: 'Expected fight over time', fight: felarxExpected },
};

/** A battle group's run, told by how many of it died. */
export const Group: Story = { args: { pick: 'Median of 10 runs', fight: groupMedianRun } };

/** The run shown is for an older pick, while the new one is fought. */
export const OutOfDate: Story = { args: { fight: felarx.fight, isStale: true } };

/** A melee weapon's run, in its words: swings and hits, not shots and pellets (ABA-384). */
export const Melee: Story = {
  args: { fight: gram.fight, weapon: 'Gram Prime', words: MELEE_WORDS },
};

/** The run is still being fought. */
export const Working: Story = {};
