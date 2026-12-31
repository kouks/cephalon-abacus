import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn } from 'storybook/test';

import type { Scenario } from '@abacus/data/schema/scenario';

import { meleeContextOf } from '@/testing/melee';
import { scenarioOf } from '@/testing/scenario';
import { Button } from '@/ui/Button/Button';

import { MeleeDialog, type MeleeDialogProps } from './MeleeDialog';

const buildOf = (weaponId: string, build: Partial<Scenario['build']> = {}) =>
  scenarioOf({ weaponId, ...build }).build;

/** A button that opens it, as the Melee button does, on a build it keeps. */
const Opener = (args: MeleeDialogProps) => {
  const [isOpen, setOpen] = useState(args.isOpen);
  const [build, setBuild] = useState(args.build);
  const [headshots, setHeadshots] = useState(args.headshots);
  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    args.onOpenChange(next);
  };
  const handleChange = (next: Scenario['build']) => {
    setBuild(next);
    args.onChange(next);
  };
  return (
    <>
      <Button onPress={() => handleOpenChange(true)}>Melee</Button>
      <MeleeDialog
        {...args}
        build={build}
        isOpen={isOpen}
        onOpenChange={handleOpenChange}
        onChange={handleChange}
        headshots={headshots}
        onHeadshotsChange={(next) => {
          setHeadshots(next);
          args.onHeadshotsChange(next);
        }}
      />
    </>
  );
};

const meta = {
  title: 'Melee/MeleeDialog',
  component: MeleeDialog,
  args: {
    build: buildOf('gram-prime', {
      stance: { id: 'cleaving-whirlwind', combo: 'forward' },
      heavyAt: 12,
    }),
    context: meleeContextOf('gram-prime'),
    buildName: 'A · Gram Prime',
    isOpen: true,
    onOpenChange: fn(),
    onChange: fn(),
    headshots: 0.15,
    onHeadshotsChange: fn(),
  },
  render: (args) => <Opener {...args} />,
} satisfies Meta<typeof MeleeDialog>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Cleaving Whirlwind in the slot, its forward combo, Broken Bull, a heavy attack at 12x. */
export const Stance: Story = {};

/** No stance: the heavy blade's own combos, every one the same, so there is no choice of them. */
export const NoStance: Story = {
  args: {
    build: buildOf('gram-prime', { stance: { id: 'stanceless-heavy-blade', combo: 'neutral' } }),
  },
};

/** Heavy attacks alone, from a 12x combo: no combo to swing and no heavy rule. */
export const HeavyAttack: Story = {
  args: {
    build: buildOf('gram-prime', {
      attackId: 'heavy',
      combo: 220,
      stance: { id: 'cleaving-whirlwind' },
    }),
  },
};

/** Glaive Prime's six firing modes, in a Select. */
export const Glaive: Story = {
  args: {
    build: buildOf('glaive-prime'),
    context: meleeContextOf('glaive-prime'),
    buildName: 'A · Glaive Prime',
  },
};

/** A Tennokai mod on the build: a heavy attack on every opportunity, beside the heavy rule (ABA-428). */
export const Tennokai: Story = {
  args: {
    build: buildOf('gram-prime', {
      stance: { id: 'cleaving-whirlwind', combo: 'forward' },
      heavyOnOpportunity: true,
    }),
    context: { ...meleeContextOf('gram-prime'), hasTennokai: true },
  },
};

/** Innodem with a Tennokai mod: only its Tennokai heavy attacks turn the form on (ABA-604). */
export const IncarnonOnTennokai: Story = {
  args: {
    build: buildOf('innodem', { heavyOnOpportunity: 'form' }),
    context: { ...meleeContextOf('innodem'), hasTennokai: true },
    buildName: 'A · Innodem',
  },
};

/** Innodem, a melee Incarnon weapon: a heavy attack only to turn its form on, after Never (ABA-386). */
export const Incarnon: Story = {
  args: {
    build: buildOf('innodem', { heavyAt: 'form' }),
    context: meleeContextOf('innodem'),
    buildName: 'A · Innodem',
  },
};
