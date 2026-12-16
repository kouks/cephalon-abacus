import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { ComparisonDialog } from './ComparisonDialog';

const meta = {
  title: 'Compare/ComparisonDialog',
  component: ComparisonDialog,
  args: {
    title: 'Add comparison',
    confirmLabel: 'Compare',
    builds: [
      { id: '1', label: 'A · Felarx', name: 'Felarx' },
      { id: '2', label: 'B · Felarx · Heat', name: 'Felarx · Heat' },
      { id: '3', label: 'C · Laetum', name: 'Laetum' },
    ],
    ticked: [],
    isOpen: true,
    onOpenChange: fn(),
    onConfirm: fn(),
  },
  // A build's label is the player's own words, left as typed: no damage marks (ABA-292).
  parameters: { damageMarks: false },
} satisfies Meta<typeof ComparisonDialog>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A new comparison, every build ticked as it opens: the name follows the ticks, the header too. */
export const NewComparison: Story = { args: { place: 0, ticked: ['1', '2', '3'] } };

/** Six ticked of seven: the seventh waits. */
export const SixTicked: Story = {
  args: {
    place: 1,
    builds: ['Felarx', 'Felarx · Heat', 'Laetum', 'Soma', 'Braton', 'Torid', 'Phenmor'].map(
      (name, index) => ({
        id: String(index + 1),
        label: `${String.fromCharCode(65 + index)} · ${name}`,
        name,
      }),
    ),
    ticked: ['1', '2', '3', '4', '5', '6'],
  },
};

/** A comparison's builds, changed from its menu: those it compares are ticked. */
export const ChangeBuilds: Story = {
  args: { title: 'Change builds', confirmLabel: 'Save', ticked: ['1', '3'] },
};
