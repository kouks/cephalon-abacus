import type { Meta, StoryObj } from '@storybook/react-vite';
import { userEvent } from 'storybook/test';

import { Slider } from './Slider';

const meta = {
  title: 'Controls/Slider',
  component: Slider,
  args: {
    label: 'Ability strength',
    defaultValue: 1.45,
    minValue: 0.5,
    maxValue: 4,
    step: 0.05,
    unit: 'percent',
  },
} satisfies Meta<typeof Slider>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Percent: Story = {};

export const Metres: Story = {
  args: {
    label: 'Distance to the target',
    defaultValue: 12,
    minValue: 0,
    maxValue: 50,
    step: 1,
    unit: 'metre',
  },
};

export const FocusVisible: Story = {
  play: async () => {
    await userEvent.tab();
  },
};

export const WithDescription: Story = { args: { description: "Rhino's, for Roar" } };

export const Disabled: Story = {
  args: { disabledReason: 'No ability in the build scales with it' },
};
