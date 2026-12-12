import type { Meta, StoryObj } from '@storybook/react-vite';
import { userEvent } from 'storybook/test';

import { Button } from '../Button/Button';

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
  // A build's label is the player's own words, left as typed: no damage marks (ABA-292).
  parameters: { damageMarks: false },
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

/** A run's views, each with how many it shows, and what they share at the row's end. */
export const CountsAndActions: Story = {
  args: {
    label: 'Views of the run',
    tabs: [
      { id: 'graphs', label: 'Graphs', count: 2, content: 'The graphs.' },
      { id: 'timeline', label: 'Timeline', count: 6, content: 'The timeline.' },
    ],
    actions: (
      <Button icon="reset" variant="secondary">
        Whole run
      </Button>
    ),
  },
};
