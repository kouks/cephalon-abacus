import type { Meta, StoryObj } from '@storybook/react-vite';

import { Loading } from './Loading';

const meta = {
  title: 'Feedback/Loading',
  component: Loading,
  args: { label: 'Working out the damage' },
} satisfies Meta<typeof Loading>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Results: Story = {};

export const Short: Story = { args: { lines: 1 } };
