import type { Meta, StoryObj } from '@storybook/react-vite';

import { felarx } from '@/testing/fight';
import { library } from '@/testing/library';
import { felarxExpected } from '@/testing/runs';
import { memoryStorage } from '@/testing/storage';

import { SampleRunSection } from './SampleRunSection';

const meta = {
  title: 'Shell/SampleRunSection',
  component: SampleRunSection,
  args: { library, weapon: 'Felarx', title: 'Run 1', pick: 'Median' },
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

/** The run shown is for an older pick, while the new one is fought. */
export const OutOfDate: Story = { args: { fight: felarx.fight, isStale: true } };

/** The run is still being fought. */
export const Working: Story = {};
