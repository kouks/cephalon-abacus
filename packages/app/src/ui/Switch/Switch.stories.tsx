import type { Meta, StoryObj } from '@storybook/react-vite';
import { userEvent } from 'storybook/test';

import { Switch } from './Switch';

const meta = {
  title: 'Controls/Switch',
  component: Switch,
  args: { label: 'Aiming' },
} satisfies Meta<typeof Switch>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Off: Story = {};

export const On: Story = { args: { defaultSelected: true } };

export const FocusVisible: Story = {
  play: async () => {
    await userEvent.tab();
  },
};

export const Disabled: Story = { args: { disabledReason: "Melee weapons can't aim" } };
