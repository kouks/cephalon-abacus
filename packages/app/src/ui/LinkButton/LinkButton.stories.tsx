import type { Meta, StoryObj } from '@storybook/react-vite';
import { userEvent } from 'storybook/test';

import { LinkButton } from './LinkButton';

const meta = {
  title: 'Controls/LinkButton',
  component: LinkButton,
  args: { href: '#compare', children: 'Compare builds' },
} satisfies Meta<typeof LinkButton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Secondary: Story = {};

export const Primary: Story = { args: { variant: 'primary' } };

export const FocusVisible: Story = {
  play: async () => {
    await userEvent.tab();
  },
};
