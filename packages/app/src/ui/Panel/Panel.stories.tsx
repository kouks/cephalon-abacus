import type { Meta, StoryObj } from '@storybook/react-vite';

import { band, ruled } from '../Band.css';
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

/** A band's part, as the fight conditions lay theirs out, a rule between them. */
export const Parts: Story = {
  args: { variant: 'part', actions: <Button variant="secondary">Add buff or debuff</Button> },
  render: (args) => (
    <div className={`${band} ${ruled}`} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
      <Panel {...args} />
      <Panel variant="part" title="Effort" summary="Where the shots go">
        {args.children}
      </Panel>
    </div>
  ),
};
