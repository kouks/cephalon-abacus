import type { Meta, StoryObj } from '@storybook/react-vite';

import { must } from '@abacus/data/assert';

import { debuffLanesOf } from '@/sample/debuffLanes';
import { library } from '@/testing/library';
import { felarxExpected, felarxMedianRun } from '@/testing/runs';

import { StackLane } from './StackLane';

const laneOf = (fight: typeof felarxMedianRun, status: string) => {
  const { label, detail, color, most, steps, procs } = must(
    debuffLanesOf(fight, library).find((each) => each.key === status),
    `${status} is on the enemy`,
  );
  return { label, detail, color, most, steps, procs, end: fight.lasted };
};

const meta = {
  title: 'Graphs/StackLane',
  component: StackLane,
  args: laneOf(felarxMedianRun, 'bleed'),
} satisfies Meta<typeof StackLane>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Bleed, which takes any number of stacks: its scale is the most it had. */
export const Bleed: Story = {};

/** Weakened, capped at 5: its scale is its cap. */
export const Weakened: Story = { args: laneOf(felarxMedianRun, 'weakened') };

/** Bleed in expected value: shares of stacks, and procs as likely as each. */
export const ExpectedValue: Story = { args: laneOf(felarxExpected, 'bleed') };
