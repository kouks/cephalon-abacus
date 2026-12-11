import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn, userEvent } from 'storybook/test';

import { weaponOf } from '@/testing/library';
import { band } from '@/ui/Band.css';

import { EvolutionPicker } from './EvolutionPicker';

const meta = {
  title: 'Incarnon/EvolutionPicker',
  component: EvolutionPicker,
  // The foot of the weapon's band.
  decorators: [
    (Story) => (
      <div className={band}>
        <Story />
      </div>
    ),
  ],
  args: {
    weapon: weaponOf('felarx'),
    evolutions: [
      'felarx-frictionless-flight',
      'felarx-evolved-autoloader',
      'felarx-racking-wrath',
      'felarx-devastating-attrition',
    ],
    onEvolutionsChange: fn(),
  },
  // Open, as it starts folded.
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Show Incarnon' }));
  },
  render: (args) => {
    const Stateful = () => {
      const [evolutions, setEvolutions] = useState(args.evolutions);
      return (
        <EvolutionPicker
          {...args}
          evolutions={evolutions}
          onEvolutionsChange={(next) => {
            setEvolutions(next);
            args.onEvolutionsChange(next);
          }}
        />
      );
    };
    return <Stateful />;
  },
} satisfies Meta<typeof EvolutionPicker>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Felarx, a choice in every tier: weak point hits charge its form. */
export const Felarx: Story = {};

/** Laetum with tier III left empty. */
export const Laetum: Story = {
  args: {
    weapon: weaponOf('laetum'),
    evolutions: ['laetum-rapid-wrath', 'laetum-caput-mortuum', 'laetum-overwhelming-attrition'],
  },
};

/** Innodem, a melee weapon: a heavy attack turns its form on. */
export const Innodem: Story = {
  args: { weapon: weaponOf('innodem'), evolutions: ['innodem-bladed-harmony'] },
};

/** Torid with its Genesis: three tiers, and direct hits charge it. */
export const Torid: Story = { args: { weapon: weaponOf('torid'), evolutions: [] } };

/** Folded, as the weapon's band starts it: what is chosen, in a line. */
export const Folded: Story = { play: () => Promise.resolve() };
