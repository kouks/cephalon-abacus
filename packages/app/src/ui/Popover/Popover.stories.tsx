import type { Meta, StoryObj } from '@storybook/react-vite';
import { userEvent } from 'storybook/test';

import { Button } from '../Button/Button';
import { Switch } from '../Switch/Switch';
import { TextField } from '../TextField/TextField';
import { Popover } from './Popover';

const meta = {
  title: 'Overlays/Popover',
  component: Popover,
  args: {
    trigger: <Button icon="chevronDown">Graph settings</Button>,
    label: 'Graph settings',
    children: (
      <div style={{ display: 'grid', gap: 12 }}>
        <TextField label="Title" defaultValue="Damage" />
        <Switch label="Stack the series" defaultSelected />
      </div>
    ),
  },
} satisfies Meta<typeof Popover>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Closed: Story = {};

export const Open: Story = {
  play: async () => {
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
  },
};
