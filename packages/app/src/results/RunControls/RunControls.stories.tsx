import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn } from 'storybook/test';

import { lancerFight } from '@/testing/results';

import { fightProgress } from '../fightProgress';
import { RunControls } from './RunControls';

const drawn = { ...lancerFight, mode: 'montecarlo' } as const;
const doneOf = (done: number) => fightProgress({ scenario: drawn, done });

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

/** Expected value: one run, so no runs, seed or Run again, and a line saying why. */
export const Expected: Story = {};

/** Monte Carlo, 120 of 200 runs done. */
export const Running: Story = {
  args: { scenario: drawn, progress: doneOf(120) },
};

/** Monte Carlo, every run done. */
export const Done: Story = {
  args: { scenario: drawn, progress: doneOf(200) },
};

/** Monte Carlo, its runs of an older build: Run, and the tag that says so (ABA-321). */
export const OutOfDate: Story = {
  args: { scenario: drawn, progress: doneOf(200), isOutOfDate: true },
};
