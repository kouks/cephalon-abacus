import type { Meta, StoryObj } from '@storybook/react-vite';
import { userEvent } from 'storybook/test';

import { Stepper } from './Stepper';

const meta = {
  title: 'Controls/Stepper',
  component: Stepper,
  args: { label: 'Galvanized Chamber stacks', defaultValue: 3, maxValue: 5 },
} satisfies Meta<typeof Stepper>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const AtMost: Story = { args: { defaultValue: 5 } };

export const FocusVisible: Story = {
  play: async () => {
    await userEvent.tab();
  },
};

export const Invalid: Story = { args: { errorMessage: 'Stacks need a kill to start' } };

export const Disabled: Story = {
  args: { disabledReason: 'Turn the condition on to set its stacks' },
};
