import type { Meta, StoryObj } from '@storybook/react-vite';
import { userEvent } from 'storybook/test';

import { Tabs } from './Tabs';

const meta = {
  title: 'Panels/Tabs',
  component: Tabs,
  args: {
    label: 'Builds',
    tabs: [
      { id: 'a', label: 'Soma Prime · Viral crit', content: 'The first build.' },
      { id: 'b', label: 'Soma Prime · Corrosive', content: 'The second build.' },
      { id: 'c', label: 'Hek · Gas', content: 'The third build.' },
    ],
  },
} satisfies Meta<typeof Tabs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const FocusVisible: Story = {
  play: async ({ canvas }) => {
    // The tabs mount a second time once the collection is built: wait for them.
    await canvas.findAllByRole('tab');
    await userEvent.tab();
  },
};
