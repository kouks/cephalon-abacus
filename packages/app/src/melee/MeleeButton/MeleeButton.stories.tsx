import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn } from 'storybook/test';

import type { Scenario } from '@abacus/data/schema/scenario';

import { meleeContextOf } from '@/testing/melee';
import { scenarioOf } from '@/testing/scenario';

import { MeleeButton, type MeleeButtonProps } from './MeleeButton';

const buildOf = (weaponId: string, build: Partial<Scenario['build']> = {}) =>
  scenarioOf({ weaponId, ...build }).build;

/** The button on a build it keeps, as the weapon column has it: each change shows at once. */
const Kept = (args: MeleeButtonProps) => {
  const [build, setBuild] = useState(args.build);
  const handleChange = (next: Scenario['build']) => {
    setBuild(next);
    args.onChange(next);
  };
  return <MeleeButton {...args} build={build} onChange={handleChange} />;
};

const meta = {
  title: 'Melee/MeleeButton',
  component: MeleeButton,
  // As wide as the weapon column.
  decorators: [
    (Story) => (
      <div style={{ maxWidth: '20rem' }}>
        <Story />
      </div>
    ),
  ],
  args: {
    build: buildOf('gram-prime', { stance: { id: 'stanceless-heavy-blade', combo: 'neutral' } }),
    context: meleeContextOf('gram-prime'),
    buildName: 'A · Gram Prime',
    onChange: fn(),
    headshots: 0.15,
    onHeadshotsChange: fn(),
  },
  render: (args) => <Kept {...args} />,
} satisfies Meta<typeof MeleeButton>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A new Gram Prime build: the normal attack, swinging the class's own combo. */
export const NoStance: Story = {};

/** Cleaving Whirlwind's forward combo, a heavy attack at 12x. */
export const ForwardCombo: Story = {
  args: {
    build: buildOf('gram-prime', {
      stance: { id: 'cleaving-whirlwind', combo: 'forward' },
      heavyAt: 12,
    }),
  },
};

/** Heavy attacks alone, from a combo of 220 hits: 12x. */
export const HeavyAttack: Story = {
  args: {
    build: buildOf('gram-prime', {
      attackId: 'heavy',
      combo: 220,
      stance: { id: 'cleaving-whirlwind' },
    }),
  },
};

/** Glaive Prime: six firing modes, which the dialog lists in a Select. */
export const Glaive: Story = {
  args: {
    build: buildOf('glaive-prime', { attackId: 'charged-throw' }),
    context: meleeContextOf('glaive-prime'),
    buildName: 'A · Glaive Prime',
  },
};

/** Innodem heavy attacks only to turn its Incarnon form on (ABA-386). */
export const Incarnon: Story = {
  args: {
    build: buildOf('innodem', { heavyAt: 'form' }),
    context: meleeContextOf('innodem'),
    buildName: 'A · Innodem',
  },
};
