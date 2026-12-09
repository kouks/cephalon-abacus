import type { Meta, StoryObj } from '@storybook/react-vite';
import { userEvent } from 'storybook/test';

import { Checkbox } from './Checkbox';

const meta = {
  title: 'Controls/Checkbox',
  component: Checkbox,
  args: { label: 'Roar' },
} satisfies Meta<typeof Checkbox>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Off: Story = {};

export const On: Story = { args: { defaultSelected: true } };

export const WithDescription: Story = {
  args: { description: '+50% faction damage, at 145% strength' },
};

export const FocusVisible: Story = {
  play: async () => {
    await userEvent.tab();
  },
};

export const Invalid: Story = { args: { errorMessage: 'Roar and Subsumed Roar don’t stack' } };

export const Disabled: Story = { args: { disabledReason: "Rhino isn't in the squad" } };
