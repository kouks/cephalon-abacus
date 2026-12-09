import type { Meta, StoryObj } from '@storybook/react-vite';
import { userEvent } from 'storybook/test';

import { Button } from '../Button/Button';
import { Tooltip } from './Tooltip';

const meta = {
  title: 'Controls/Tooltip',
  component: Tooltip,
  args: {
    content: 'Draws a new sample run from another seed',
    children: <Button>Re-roll</Button>,
  },
} satisfies Meta<typeof Tooltip>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Hover the button, or tab to it. */
export const Default: Story = {};

export const OnFocus: Story = {
  play: async () => {
    await userEvent.tab();
  },
};
