import type { Meta, StoryObj } from '@storybook/react-vite';

import { Kbd } from './Kbd';

const meta = {
  title: 'Controls/Kbd',
  component: Kbd,
  args: { keys: ['Ctrl', 'V'] },
} satisfies Meta<typeof Kbd>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Paste a screenshot of the arsenal. */
export const Paste: Story = {};

export const OneKey: Story = { args: { keys: ['Esc'] } };
