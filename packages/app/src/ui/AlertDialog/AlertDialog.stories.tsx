import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { AlertDialog } from './AlertDialog';

const meta = {
  title: 'Overlays/AlertDialog',
  component: AlertDialog,
  args: {
    title: 'Replace this build?',
    children: "The screenshot's mods take the place of the eight in Soma Prime · Viral crit.",
    confirmLabel: 'Replace build',
    onConfirm: fn(),
    isOpen: true,
    onOpenChange: fn(),
  },
} satisfies Meta<typeof AlertDialog>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Focus starts on Cancel. */
export const Destructive: Story = {
  args: { isDestructive: true },
  // A build's label is the player's own words, left as typed: no damage marks (ABA-292).
  parameters: { damageMarks: false },
};

export const Confirm: Story = {
  args: {
    title: 'Run 1,000 fights?',
    children: 'A thousand Monte Carlo runs take about ten seconds on this build.',
    confirmLabel: 'Run 1,000 fights',
  },
};
