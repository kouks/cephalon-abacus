import type { Meta, StoryObj } from '@storybook/react-vite';

import { fiveFights } from '@/testing/comparedFights';

import { HealthPlot } from './HealthPlot';

const meta = {
  title: 'Compare/HealthPlot',
  component: HealthPlot,
  args: { builds: fiveFights, end: 30, isMonteCarlo: true },
} satisfies Meta<typeof HealthPlot>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A, B and C kill early, their lines stopping at their dots; D and E never do, and run to the end. */
export const SomeKill: Story = {};
