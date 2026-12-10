import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn } from 'storybook/test';

import { library } from '@/testing/library';

import { TargetColumns } from './TargetColumns';

const meta = {
  title: 'Target/TargetColumns',
  component: TargetColumns,
  args: { library, picks: {}, onChange: fn() },
  render: (args) => {
    const Stateful = () => {
      const [picks, setPicks] = useState(args.picks);
      return (
        <TargetColumns
          {...args}
          picks={picks}
          onChange={(next) => {
            setPicks(next);
            args.onChange(next);
          }}
        />
      );
    };
    return (
      <div style={{ height: 640 }}>
        <Stateful />
      </div>
    );
  },
} satisfies Meta<typeof TargetColumns>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Nothing picked: the first step open, the rest shut. */
export const Start: Story = {};

/** Clem: nothing more to pick; its stats are the target dialog's. */
export const Clem: Story = { args: { picks: { kind: 'clem' } } };

/** One enemy: its faction opens next, the enemy still shut. */
export const OneEnemy: Story = { args: { picks: { kind: 'enemy' } } };

/** One enemy, picked: Grineer, then a Heavy Gunner Eximus. */
export const EnemyPicked: Story = {
  args: { picks: { kind: 'enemy', faction: 'grineer', enemy: 'heavy-gunner-eximus' } },
};

/** A custom enemy: its form comes with the enemy column (ABA-209). */
export const Custom: Story = { args: { picks: { kind: 'custom' } } };
