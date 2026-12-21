import type { Meta, StoryObj } from '@storybook/react-vite';

import { EmptyState } from '@/ui/EmptyState/EmptyState';

import { Feature } from './Feature';

const meta = {
  title: 'Landing/Feature',
  component: Feature,
  args: {
    title: 'DPS and time to kill, simulated',
    children:
      'A fight empties the magazine, reloads, stacks statuses and ticks their damage, second by second.',
    picture: <EmptyState title="A panel of the app">Each feature shows the app’s own.</EmptyState>,
  },
} satisfies Meta<typeof Feature>;

export default meta;

export const Default: StoryObj<typeof meta> = {};
