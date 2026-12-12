import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn } from 'storybook/test';

import { defined } from '@/ui/props';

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

/** A module that reads your armor, with no switch: its field, and what it gives at the armor set. */
export const ReadsYourArmor: Story = {
  args: {
    name: 'Primary Bulwark',
    trigger: 'reads your armor',
    fields: [
      { key: 'armor', label: 'Armor', value: 1400, minValue: 0, description: '+400% damage' },
    ],
  },
  // No switch, so no control: none of the stacks the others get.
  render: ({ name, trigger, fields }) => (
    <ConditionalRow name={name} trigger={trigger} {...defined({ fields })} />
  ),
};

/** A switch that the energy set should meet, which it doesn't: a warning under its name. */
export const UnderTheEnergy: Story = {
  args: {
    name: 'Primary Overcharge',
    trigger: 'while your energy is 90% or more',
    stacks: 1,
    maxStacks: 1,
    note: 'kept all fight',
    playerNote: { text: '100 of 150 energy set: under 90%', isWarning: true },
    fields: [
      { key: 'energy', label: 'Energy', value: 100, minValue: 0, maxValue: 150 },
      {
        key: 'maxEnergy',
        label: 'Max energy',
        value: 150,
        minValue: 0,
        description: '+52.5% multishot',
      },
    ],
  },
};
