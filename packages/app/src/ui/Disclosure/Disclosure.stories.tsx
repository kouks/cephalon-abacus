import type { Meta, StoryObj } from '@storybook/react-vite';
import { userEvent } from 'storybook/test';

import { Disclosure } from './Disclosure';

const meta = {
  title: 'Panels/Disclosure',
  component: Disclosure,
  args: {
    title: '4 more factors at 1x',
    children: 'Body part, falloff, combo and attenuation are 1x.',
  },
} satisfies Meta<typeof Disclosure>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Closed: Story = {};

export const Open: Story = { args: { defaultExpanded: true } };

export const FocusVisible: Story = {
  play: async () => {
    await userEvent.tab();
  },
};
