import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn, userEvent } from 'storybook/test';

import { SegmentedControl, type SegmentedControlProps } from './SegmentedControl';

/** Keeps what was picked, as the screen that uses it would. */
const Stateful = (args: SegmentedControlProps) => {
  const [value, setValue] = useState(args.value);
  const handleChange = (next: string) => {
    setValue(next);
    args.onChange(next);
  };
  return <SegmentedControl {...args} value={value} onChange={handleChange} />;
};

const meta = {
  title: 'Controls/SegmentedControl',
  component: SegmentedControl,
  args: {
    label: 'Hit zone',
    options: [
      { id: 'body', label: 'Body' },
      { id: 'head', label: 'Head' },
    ],
    value: 'body',
    onChange: fn(),
  },
  render: (args) => <Stateful {...args} />,
} satisfies Meta<typeof SegmentedControl>;

export default meta;

type Story = StoryObj<typeof meta>;

export const HitZone: Story = {};

export const Mode: Story = {
  args: {
    label: 'Mode',
    options: [
      { id: 'expected', label: 'Expected value' },
      { id: 'montecarlo', label: 'Monte Carlo' },
    ],
    value: 'expected',
  },
};

export const FocusVisible: Story = {
  play: async () => {
    await userEvent.tab();
  },
};

export const Disabled: Story = { args: { disabledReason: 'This enemy has no head' } };

/** A list, as an Incarnon tier's choices are, one a row. */
export const Vertical: Story = {
  args: {
    label: 'Evolution II',
    orientation: 'vertical',
    options: [
      { id: 'attuned-accuracy', label: 'Attuned Accuracy' },
      { id: 'kinetic-baffle', label: 'Kinetic Baffle' },
      { id: 'frictionless-flight', label: 'Frictionless Flight' },
    ],
    value: 'kinetic-baffle',
  },
};

/** Cards, the run to analyze, each its label over its run (ABA-265). */
export const Cards: Story = {
  args: {
    label: 'Run to analyze',
    variant: 'cards',
    options: [
      { id: 'fastest', label: 'Most damage', detail: 'Run 112 · 3,718 DPS' },
      { id: 'median', label: 'Median', detail: 'Run 57 · 3,363 DPS' },
      { id: 'slowest', label: 'Least damage', detail: 'Run 9 · 3,022 DPS' },
    ],
    value: 'median',
  },
};

/** No card chosen: the run was picked from the histogram. */
export const CardsNoneChosen: Story = { args: { ...Cards.args, value: undefined } };
