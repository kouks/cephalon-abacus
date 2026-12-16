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
    hasName: true,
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

/** A new comparison: nothing ticked, so Compare waits for two builds, and the name follows the ticks. */
export const NewComparison: Story = {};

/** A comparison's builds, changed from its menu: those it compares are ticked. */
export const ChangeBuilds: Story = {
  args: { title: 'Change builds', confirmLabel: 'Save', hasName: false, ticked: ['1', '3'] },
};
