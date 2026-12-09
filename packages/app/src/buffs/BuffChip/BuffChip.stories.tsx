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
    onRemove: fn(),
  },
  render: (args) => {
    const Stateful = () => {
      const [strength, setStrength] = useState(args.abilityStrength);
      return (
        <BuffChip
          {...args}
          {...(strength !== undefined && { abilityStrength: strength })}
          onStrengthChange={(next) => {
            setStrength(next);
            args.onStrengthChange(next);
          }}
        />
      );
    };
    return <Stateful />;
  },
} satisfies Meta<typeof BuffChip>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Roar at the player's 245% strength. */
export const PlayersStrength: Story = {};

/** Roar at another strength than the player's: a squadmate's 300%. */
export const OtherStrength: Story = { args: { abilityStrength: 3 } };

/** Damage Blessing doesn't scale, so it has no strength. */
export const NoStrength: Story = { args: { module: moduleOf('damage-blessing') } };

/** Toxic Lash adds an extra hit of Toxin. */
export const ExtraHit: Story = { args: { module: moduleOf('toxic-lash') } };

export const WarframeArcane: Story = { args: { module: moduleOf('arcane-avenger') } };

/** Sonar, a debuff on the enemy. */
export const Debuff: Story = { args: { module: moduleOf('sonar'), playerStrength: 1 } };
