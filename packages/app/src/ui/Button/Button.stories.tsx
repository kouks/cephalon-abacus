import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn, userEvent } from 'storybook/test';

import { Button } from './Button';

const meta = {
  title: 'Controls/Button',
  component: Button,
  args: { variant: 'primary', onPress: fn() },
} satisfies Meta<typeof Button>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { children: 'Save build' } };

export const Secondary: Story = { args: { children: 'Share', variant: 'secondary' } };

export const Ghost: Story = { args: { children: 'Reset', variant: 'ghost' } };

export const Large: Story = { args: { children: 'Save build', size: 'lg' } };

export const WithIcon: Story = {
  args: { children: 'Add arcane', icon: 'plus', variant: 'secondary' },
};

export const IconOnly: Story = {
  args: { icon: 'chevronRight', label: 'Next shot', variant: 'secondary' },
};

/** Tab to it: the ring shows on keyboard focus alone. */
export const FocusVisible: Story = {
  args: { children: 'Save build' },
  play: async () => {
    await userEvent.tab();
  },
};

/** Still focusable, so its reason can be read: hover, focus or press it. */
export const Disabled: Story = {
  args: { children: 'Save build', disabledReason: 'Nothing has changed since it was saved' },
  play: async () => {
    await userEvent.tab();
  },
};
