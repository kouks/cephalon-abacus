import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn } from 'storybook/test';

import { library, weaponOf } from '@/testing/library';
import { scenarioOf } from '@/testing/scenario';
import { band } from '@/ui/Band.css';

import { CombatPanel } from './CombatPanel';

const meta = {
  title: 'Combat/CombatPanel',
  component: CombatPanel,
  // A part of the fight conditions' band, as wide as the screen gives it.
  decorators: [
    (Story) => (
      <div className={band} style={{ maxWidth: '28rem' }}>
        <Story />
      </div>
    ),
  ],
  args: {
    weapon: weaponOf('soma-prime'),
    scenario: { ...scenarioOf({ weaponId: 'soma-prime', abilityStrength: 2.45 }), killRate: 0.5 },
    stances: [...library.stances.values()],
    onChange: fn(),
  },
  render: (args) => {
    const Stateful = () => {
      const [scenario, setScenario] = useState(args.scenario);
      return (
        <CombatPanel
          {...args}
          scenario={scenario}
          onChange={(next) => {
            setScenario(next);
            args.onChange(next);
          }}
        />
      );
    };
    return <Stateful />;
  },
} satisfies Meta<typeof CombatPanel>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Soma Prime aims, but has no scope or sniper combo. A kill elsewhere every 2 s. */
export const Gun: Story = {};

/** Gram Prime at 47 hits, a heavy attack at 3x, in its stanceless block combo. */
export const Melee: Story = {
  args: {
    weapon: weaponOf('gram-prime'),
    scenario: scenarioOf({
      weaponId: 'gram-prime',
      combo: 47,
      heavyAt: 3,
      stance: { id: 'stanceless-heavy-blade', combo: 'block' },
    }),
  },
};

/** Vectis Prime aimed at its second zoom level, 15 hits into its shot combo. */
export const Sniper: Story = {
  args: {
    weapon: weaponOf('vectis-prime'),
    scenario: scenarioOf({ weaponId: 'vectis-prime', aiming: 6, sniperCombo: 15 }),
  },
};

/** Felarx, an Incarnon weapon, which swaps to its form in the fight whenever it can. */
export const Incarnon: Story = {
  args: {
    weapon: weaponOf('felarx'),
    scenario: scenarioOf({ weaponId: 'felarx', incarnonForm: true }),
  },
};
