import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn } from 'storybook/test';

import { library } from '@/testing/library';
import { lancerFight } from '@/testing/results';

import { EffortFields } from './EffortFields';

const meta = {
  title: 'Target/EffortFields',
  component: EffortFields,
  args: { scenario: lancerFight, library, onChange: fn() },
  render: (args) => {
    const Stateful = () => {
      const [scenario, setScenario] = useState(args.scenario);
      return (
        <EffortFields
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
} satisfies Meta<typeof EffortFields>;

export default meta;

type Story = StoryObj<typeof meta>;

/** At a Lancer, 60% of shots on its head, 10 m off. */
export const Lancer: Story = {};

/** At an Ancient Disruptor, whose upper back is a weak point besides its head, from 30 m, missing by 1.5 m. */
export const AncientDisruptor: Story = {
  args: {
    scenario: {
      ...lancerFight,
      enemy: { id: 'ancient-disruptor', level: 30, steelPath: false, modifiers: [] },
      aim: { head: 0.4, body: 0.6, missBy: 1.5 },
      distance: 30,
    },
  },
};
