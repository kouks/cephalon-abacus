import type { Meta, StoryObj } from '@storybook/react-vite';

import { Button } from '../Button/Button';
import { Panel } from './Panel';

const meta = {
  title: 'Panels/Panel',
  component: Panel,
  args: {
    title: 'Damage timeline',
    children: <p style={{ margin: 0 }}>Select a shot to see how its damage was made.</p>,
  },
} satisfies Meta<typeof Panel>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithSummaryAndActions: Story = {
  args: {
    summary: 'Simulated run, seed 1042 · killed on shot 22 at 1.40 s',
    actions: <Button>Re-roll</Button>,
  },
};
