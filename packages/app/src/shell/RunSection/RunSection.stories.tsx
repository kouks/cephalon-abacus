import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { library } from '@/testing/library';
import { fightProgress } from '@/results/fightProgress';
import { lancerFight, resultsOf } from '@/testing/results';

import { RunSection } from './RunSection';

const drawn = { ...lancerFight, mode: 'montecarlo', runs: 50 } as const;
const { result, fight } = resultsOf(drawn);
const doneOf = (done: number) => fightProgress({ scenario: drawn, done });

const meta = {
  title: 'Shell/RunSection',
  component: RunSection,
  args: {
    library,
    scenario: drawn,
    onChange: fn(),
    onRerun: fn(),
    onTargetChange: fn(),
    onShowWarnings: fn(),
    onShowLeftOut: fn(),
  },
} satisfies Meta<typeof RunSection>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Soma Prime at a level 60 Lancer over 50 Monte Carlo runs, all done. */
export const Fought: Story = {
  args: { reply: { status: 'evaluated', result }, fight, progress: doneOf(50) },
};

/** The damage worked out, the runs on their way. */
export const Running: Story = {
  args: { reply: { status: 'evaluated', result }, progress: doneOf(20) },
};

/** The last results kept, tagged Updating, while the engine works on a change. */
export const OutOfDate: Story = {
  args: { reply: { status: 'evaluated', result }, fight, progress: doneOf(0), isStale: true },
};

/** The damage worked out again, the fight of the change still to come: its numbers kept till then. */
export const FightUpdating: Story = {
  args: { reply: { status: 'evaluated', result }, fight, progress: doneOf(0), isFightStale: true },
};

/** Before the engine answers. */
export const Working: Story = {};

/** A scenario the Worker refused, with why. */
export const Invalid: Story = {
  args: { reply: { status: 'invalid', problems: ['build.weaponId: Expected an id'] } },
};

/** The engine threw. */
export const Failed: Story = {
  args: { reply: { status: 'failed', message: 'No weapon "brat0n"' } },
};
