import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn } from 'storybook/test';

import { lancerFight } from '@/testing/results';

import { RunControls } from './RunControls';

const meta = {
  title: 'Results/RunControls',
  component: RunControls,
  args: { scenario: lancerFight, onChange: fn(), onRerun: fn() },
  render: (args) => {
    const Stateful = () => {
      const [scenario, setScenario] = useState(args.scenario);
      return (
        <RunControls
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
} satisfies Meta<typeof RunControls>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Expected value: runs, seed and Run again say why they are off. */
export const Expected: Story = {};

/** Monte Carlo, 120 of 200 runs done. */
export const Running: Story = {
  args: { scenario: { ...lancerFight, mode: 'montecarlo' }, done: 120 },
};

/** Monte Carlo, every run done. */
export const Done: Story = {
  args: { scenario: { ...lancerFight, mode: 'montecarlo' }, done: 200 },
};
