import type { Meta, StoryObj } from '@storybook/react-vite';
import { userEvent } from 'storybook/test';

import { TextField } from './TextField';

const meta = {
  title: 'Controls/TextField',
  component: TextField,
  args: { label: 'Build name', defaultValue: 'Viral crit' },
} satisfies Meta<typeof TextField>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Empty: Story = { args: { defaultValue: '', placeholder: 'Soma Prime build' } };

export const WithDescription: Story = { args: { description: 'Shown when the build is shared' } };

export const FocusVisible: Story = {
  play: async () => {
    await userEvent.tab();
  },
};

export const Invalid: Story = {
  args: { defaultValue: '', errorMessage: 'Give the build a name' },
};

export const Disabled: Story = { args: { disabledReason: "Shared builds can't be renamed" } };
