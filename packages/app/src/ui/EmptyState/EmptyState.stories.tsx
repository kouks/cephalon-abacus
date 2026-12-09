import type { Meta, StoryObj } from '@storybook/react-vite';

import { Button } from '../Button/Button';
import { EmptyState } from './EmptyState';

const meta = {
  title: 'Panels/EmptyState',
  component: EmptyState,
  args: {
    title: 'No mods yet',
    children: 'Add mods one by one, or paste a screenshot of the arsenal to read the whole build.',
  },
} satisfies Meta<typeof EmptyState>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithAction: Story = {
  args: {
    title: 'No graphs',
    children: 'Add a graph to follow damage, health, buffs or statuses over the sample run.',
    action: <Button icon="plus">Add a graph</Button>,
  },
};
