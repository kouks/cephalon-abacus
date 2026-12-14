import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn } from 'storybook/test';

import { ConditionalRow } from './ConditionalRow';

const meta = {
  title: 'Conditions/ConditionalRow',
  component: ConditionalRow,
  args: {
    name: 'Galvanized Hell',
    trigger: 'on kill',
    stacks: 4,
    maxStacks: 4,
    onChange: fn(),
  },
  render: (args) => {
    const Stateful = () => {
      const [stacks, setStacks] = useState(args.stacks ?? 0);
      return (
        <ConditionalRow
          {...args}
          stacks={stacks}
          onChange={(next) => {
            setStacks(next);
            args.onChange?.(next);
          }}
        />
      );
    };
    return <Stateful />;
  },
} satisfies Meta<typeof ConditionalRow>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Stacks to a most: a stepper. */
export const Stacks: Story = {};

/** One stack: a switch. */
export const OnOrOff: Story = {
  args: {
    name: 'Bladed Rounds',
    stacks: 1,
    maxStacks: 1,
  },
};

/** Stacks that are casts, which the stepper says under it. */
export const Casts: Story = {
  args: {
    name: 'Melee Exposure',
    trigger: 'on ability cast',
    stacks: 4,
    maxStacks: 4,
    noun: 'casts',
    note: 'kept all fight',
  },
};

/** A trigger the fight never meets keeps the stacks set. */
export const NeverMet: Story = {
  args: {
    name: 'Melee Crescendo',
    trigger: 'on finisher kill',
    stacks: 40,
    maxStacks: 40,
    note: 'kept all fight',
  },
};

/** Aiming sets it, so it can't be set here: it says so in place of a control. */
export const SetElsewhere: Story = {
  args: {
    name: 'Galvanized Scope',
    trigger: 'while aiming',
    stacks: 1,
    maxStacks: 1,
    setBy: 'Set by Aiming, in Combat and effort',
  },
};

/** Secondary Surge: its casts, and the energy they leave, the one stat a row keeps (ABA-356). */
export const MeanEnergyLeft: Story = {
  args: {
    name: 'Secondary Surge',
    trigger: 'on ability cast',
    stacks: 2,
    maxStacks: 14,
    noun: 'casts',
    note: 'the next shot spends them',
    playerNote: 'A cast adds 0.5% of your energy: 1.75x at 150',
    fields: [
      {
        key: 'energy',
        label: 'Mean energy left',
        value: 150,
        minValue: 0,
        maxValue: 150,
        description: '+75% a cast',
      },
    ],
  },
};
