import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn } from 'storybook/test';

import { library } from '@/testing/library';
import { lancerFight } from '@/testing/results';

import { EnemyFields } from './EnemyFields';

const meta = {
  title: 'Target/EnemyFields',
  component: EnemyFields,
  args: { scenario: lancerFight, library, onChange: fn() },
  render: (args) => {
    const Stateful = () => {
      const [scenario, setScenario] = useState(args.scenario);
      return (
        <EnemyFields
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
} satisfies Meta<typeof EnemyFields>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A Lancer with 4 Viral stacks on it. */
export const Lancer: Story = {};

/** A Steel Path Heavy Gunner Eximus with Corrosive and Viral on it, its shields just broken, behind a Guardian ward. */
export const SteelPathEximus: Story = {
  args: {
    scenario: {
      ...lancerFight,
      enemy: {
        id: 'heavy-gunner-eximus',
        level: 165,
        steelPath: true,
        statuses: { virus: 10, corrosion: 5 },
        broken: ['shield'],
        modifiers: [{ moduleId: 'guardian-eximus-ward' }],
      },
    },
  },
};
