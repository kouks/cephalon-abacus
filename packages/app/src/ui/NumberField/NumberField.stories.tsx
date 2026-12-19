import type { Meta, StoryObj } from '@storybook/react-vite';
import { userEvent } from 'storybook/test';

import { NumberField } from './NumberField';

const meta = {
  title: 'Controls/NumberField',
  component: NumberField,
  args: { label: 'Level', defaultValue: 165, minValue: 1, maxValue: 9999 },
} satisfies Meta<typeof NumberField>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Count: Story = {};

export const Percent: Story = {
  args: { label: 'Status chance', defaultValue: 0.285, unit: 'percent', minValue: 0, step: 0.001 },
};

export const Metres: Story = {
  args: { label: 'Range', defaultValue: 12, unit: 'metre', minValue: 0 },
};

export const Seconds: Story = {
  args: { label: 'Duration', defaultValue: 20, unit: 'second', minValue: 0 },
};

export const Multiplier: Story = {
  args: { label: 'Faction multiplier', defaultValue: 1.3, unit: 'multiplier', step: 0.05 },
};

export const FocusVisible: Story = {
  play: async () => {
    await userEvent.tab();
  },
};

export const Invalid: Story = { args: { errorMessage: 'Levels go up to 9,999' } };

export const Disabled: Story = { args: { disabledReason: 'Clem is always level 9,999' } };

/** In a table's cell, its label its name alone, empty and showing what it would come to. */
export const Compact: Story = {
  args: {
    label: 'Count of Lancer',
    defaultValue: NaN,
    placeholder: '11',
    isCompact: true,
    isLabelHidden: true,
  },
};

/** Its label in the box, to sit on one line with buttons of the same height. */
export const LabelInside: Story = {
  args: { label: 'Runs', defaultValue: 200, isLabelInside: true },
};
