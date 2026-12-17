import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn } from 'storybook/test';

import { moduleOf } from '@/testing/library';

import { BuffChip } from './BuffChip';

const meta = {
  title: 'Buffs/BuffChip',
  component: BuffChip,
  args: {
    module: moduleOf('roar'),
    playerStrength: 2.45,
    onStrengthChange: fn(),
    onElementChange: fn(),
    onRemove: fn(),
  },
  render: (args) => {
    const Stateful = () => {
      const [strength, setStrength] = useState(args.abilityStrength);
      const [element, setElement] = useState(args.element);
      return (
        <BuffChip
          {...args}
          {...(strength !== undefined && { abilityStrength: strength })}
          {...(element !== undefined && { element })}
          onStrengthChange={(next) => {
            setStrength(next);
            args.onStrengthChange(next);
          }}
          onElementChange={(next) => {
            setElement(next);
            args.onElementChange(next);
          }}
        />
      );
    };
    return <Stateful />;
  },
} satisfies Meta<typeof BuffChip>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Roar at the player's 245% strength, locked until Override is on. */
export const PlayersStrength: Story = {};

/** Roar overridden at another strength than the player's: a squadmate's 300%. */
export const OtherStrength: Story = { args: { abilityStrength: 3 } };

/** Damage Blessing doesn't scale, so it has no strength. */
export const NoStrength: Story = { args: { module: moduleOf('damage-blessing') } };

/** Toxic Lash adds an extra hit of Toxin. */
export const ExtraHit: Story = { args: { module: moduleOf('toxic-lash') } };

/** Resupply's ammo, of the element its caster picks: Viral, as the fight starts, and cast to reload. */
export const ElementPicked: Story = {
  args: {
    module: moduleOf('resupply'),
    element: 'viral',
    reload: { label: 'Reload using Resupply', defaultSelected: true, onChange: fn() },
  },
};

/** Sonar, a debuff on the enemy. */
export const Debuff: Story = { args: { module: moduleOf('sonar'), playerStrength: 1 } };
