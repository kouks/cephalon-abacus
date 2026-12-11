import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { GraphDialog } from './GraphDialog';

const meta = {
  title: 'Graphs/GraphDialog',
  component: GraphDialog,
  args: {
    isOpen: true,
    onOpenChange: fn(),
    title: 'Custom',
    onTitle: fn(),
    series: [
      { id: 'crits', label: 'Direct by crit tier', isSelected: false },
      { id: 'types', label: 'Direct by damage type', isSelected: false },
      { id: 'dot', label: 'DoT by status', isSelected: false },
      { id: 'health', label: 'Health', isSelected: false },
      { id: 'armor', label: 'Armor', isSelected: false },
      {
        id: 'gauge',
        label: 'Incarnon gauge',
        isSelected: false,
        disabledReason: 'The weapon has no Incarnon form',
      },
    ],
    onToggle: fn(),
    onAdd: fn(),
  },
} satisfies Meta<typeof GraphDialog>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Nothing picked yet: Add graph says why it can't, as a series the run can't draw does. */
export const Empty: Story = { args: { addReason: 'Pick a series for it to draw' } };

/** Damage by crit tier and armor picked, ready to add. */
export const Picked: Story = {
  args: {
    title: 'Crits and armor',
    series: [
      { id: 'crits', label: 'Direct by crit tier', isSelected: true },
      { id: 'types', label: 'Direct by damage type', isSelected: false },
      { id: 'armor', label: 'Armor', isSelected: true },
    ],
  },
};
