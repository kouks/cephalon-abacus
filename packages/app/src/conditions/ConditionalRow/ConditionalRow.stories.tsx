import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn } from 'storybook/test';

import { moduleOf } from '@/testing/library';

import { ConditionalRow } from './ConditionalRow';

const meta = {
  title: 'Conditions/ConditionalRow',
  component: ConditionalRow,
  args: {
    name: 'Galvanized Hell',
    trigger: 'on kill',
    stacks: 4,
    maxStacks: 4,
    lines: moduleOf('galvanized-hell').description ?? [],
    onChange: fn(),
  },
  render: (args) => {
    const Stateful = () => {
      const [stacks, setStacks] = useState(args.stacks);
      return (
        <ConditionalRow
          {...args}
          stacks={stacks}
          onChange={(next) => {
            setStacks(next);
            args.onChange(next);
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
    lines: moduleOf('bladed-rounds').description ?? [],
  },
};

/** A trigger the fight never meets keeps the stacks set. */
export const NeverMet: Story = {
  args: {
    name: 'Melee Crescendo',
    trigger: 'on finisher kill',
    stacks: 40,
    maxStacks: 40,
    lines: moduleOf('melee-crescendo').description ?? [],
    description: 'The fight never meets this: it keeps these',
  },
};

/** Aiming sets it, so it can't be set here, and says so. */
export const SetElsewhere: Story = {
  args: {
    name: 'Galvanized Scope',
    trigger: 'while aiming',
    stacks: 1,
    maxStacks: 1,
    lines: [],
    disabledReason: 'Set by Aiming, under Combat',
  },
};
