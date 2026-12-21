import type { Meta, StoryObj } from '@storybook/react-vite';

import { lancerFight, nearHeadFight, resultsOf } from '@/testing/results';

import { assumedIn } from '../results';
import { Assumptions } from './Assumptions';

const assumedOf = (scenario: typeof lancerFight) => {
  const { result, fight } = resultsOf(scenario);
  return assumedIn(result, fight);
};

const meta = {
  title: 'Results/Assumptions',
  component: Assumptions,
  args: { assumed: assumedOf(nearHeadFight) },
} satisfies Meta<typeof Assumptions>;

export default meta;

type Story = StoryObj<typeof meta>;

/** An Acceltra aimed at a head: which explosions take headshot bonuses is open, until T-102. */
export const OneOpen: Story = {};

/** Soma Prime at the same Lancer: every rule the numbers read is confirmed. */
export const AllConfirmed: Story = { args: { assumed: assumedOf(lancerFight) } };

/** A build that read none. */
export const None: Story = { args: { assumed: [] } };
