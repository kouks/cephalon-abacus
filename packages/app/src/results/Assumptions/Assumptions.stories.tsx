import type { Meta, StoryObj } from '@storybook/react-vite';

import { lancerFight, resultsOf, tauFight } from '@/testing/results';

import { assumedIn } from '../results';
import { Assumptions } from './Assumptions';

const assumedOf = (scenario: typeof lancerFight) => {
  const { result, fight } = resultsOf(scenario);
  return assumedIn(result, fight);
};

const meta = {
  title: 'Results/Assumptions',
  component: Assumptions,
  args: { assumed: assumedOf(tauFight) },
} satisfies Meta<typeof Assumptions>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Soma Prime at a Lancer with Tau's three stacks: how Tau adds chance is open, until T-9. */
export const OneOpen: Story = {};

/** The same without Tau: every rule the numbers read is confirmed. */
export const AllConfirmed: Story = { args: { assumed: assumedOf(lancerFight) } };

/** A build that read none. */
export const None: Story = { args: { assumed: [] } };
