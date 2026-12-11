import type { Conditionals } from '@abacus/data/schema/conditionals';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn } from 'storybook/test';

import { switchesOf } from '@/testing/switches';
import { band } from '@/ui/Band.css';

import { ConditionalList } from './ConditionalList';

const meta = {
  title: 'Conditions/ConditionalList',
  component: ConditionalList,
  // A part of the fight conditions' band, as wide as the screen gives it.
  decorators: [
    (Story) => (
      <div className={band} style={{ maxWidth: '28rem' }}>
        <Story />
      </div>
    ),
  ],
  args: {
    switches: switchesOf({
      weaponId: 'soma-prime',
      moduleIds: [
        'galvanized-chamber',
        'galvanized-aptitude',
        'bladed-rounds',
        'primary-merciless',
      ],
    }),
    conditionals: { all: 'on', overrides: [] },
    isAiming: false,
    onChange: fn(),
  },
  render: (args) => {
    const Stateful = () => {
      const [conditionals, setConditionals] = useState<Conditionals>(args.conditionals);
      return (
        <ConditionalList
          {...args}
          conditionals={conditionals}
          onChange={(next) => {
            setConditionals(next);
            args.onChange(next);
          }}
        />
      );
    };
    return <Stateful />;
  },
} satisfies Meta<typeof ConditionalList>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Soma Prime with kill mods and Primary Merciless: steppers up to each one's most. */
export const Gun: Story = {};

/** A few set by hand: Galvanized Chamber at 2 of 5, Merciless off. */
export const SetByHand: Story = {
  args: {
    conditionals: {
      all: 'on',
      overrides: [
        { sourceId: 'galvanized-chamber', trigger: 'onKill', state: { stacks: 2 } },
        { sourceId: 'primary-merciless', trigger: 'onKill', state: 'off' },
      ],
    },
  },
};

/** Gram Prime: melee kills and finisher kills, which the fight never meets, keep what is set. */
export const Melee: Story = {
  args: {
    switches: switchesOf({
      weaponId: 'gram-prime',
      moduleIds: ['berserker-fury', 'galvanized-reflex', 'melee-crescendo', 'arcane-fury'],
    }),
  },
};

/** Vectis Prime: Galvanized Scope counts only while aiming, which the Aiming setting switches. */
export const Sniper: Story = {
  args: {
    switches: switchesOf({
      weaponId: 'vectis-prime',
      moduleIds: ['galvanized-scope', 'argon-scope', 'primary-deadhead'],
    }),
    isAiming: true,
  },
};

/** Laetum's Overwhelming Attrition, an evolution, earns stacks on plain hits. */
export const Incarnon: Story = {
  args: {
    switches: switchesOf({
      weaponId: 'laetum',
      moduleIds: ['galvanized-shot', 'secondary-merciless'],
      evolutions: ['laetum-overwhelming-attrition'],
    }),
  },
};

export const Empty: Story = { args: { switches: [] } };
