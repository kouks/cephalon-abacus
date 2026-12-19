import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn, userEvent, within } from 'storybook/test';

import { felarxFight } from '@/testing/fight';
import {
  groupExpected,
  groupExpectedFight,
  groupMedianRun,
  groupRuns,
  groupRunsFight,
} from '@/testing/groupRuns';
import { library } from '@/testing/library';
import {
  clemFight,
  clemMedianRun,
  clemRuns,
  felarxExpected,
  felarxMedianRun,
  felarxRuns,
} from '@/testing/runs';
import { band } from '@/ui/Band.css';

import { RunsSection } from './RunsSection';

const meta = {
  title: 'Shell/RunsSection',
  component: RunsSection,
  args: { library, scenario: felarxFight, onPick: fn() },
  decorators: [
    (Story) => (
      <div className={band}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof RunsSection>;

export default meta;

type Story = StoryObj<typeof meta>;

const allKilled = { fight: felarxRuns, runFight: felarxMedianRun };

/** Felarx at a level 70 Heavy Gunner: all 200 runs killed, by time to kill, the median picked. */
export const AllKilled: Story = { args: allKilled };

/** Clem outlives every run, so the runs go by DPS, the best first. */
export const NoneKilled: Story = {
  args: { scenario: clemFight, fight: clemRuns, runFight: clemMedianRun },
};

/** The same fight in expected value: single numbers, and one column a table. */
export const ExpectedValue: Story = {
  args: { scenario: { ...felarxFight, mode: 'expected' }, fight: felarxExpected },
};

/** A battle group four runs of ten cleared: the rest one outlined bar, and its kinds' kills. */
export const Group: Story = {
  args: { scenario: groupRunsFight, fight: groupRuns, runFight: groupMedianRun },
};

/** The same group in expected value. */
export const GroupExpected: Story = {
  args: { scenario: groupExpectedFight, fight: groupExpected },
};

/** A run picked, waiting to be fought again: a dash in its column until it is. */
export const RunWaiting: Story = { args: { fight: felarxRuns } };

/** Folded to a line of the runs' marks. */
export const Folded: Story = {
  args: allKilled,
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Hide runs' }));
  },
};

/** The last runs kept, tagged Updating, while the engine works on a change. */
export const OutOfDate: Story = { args: { ...allKilled, isStale: true } };

/** Before the first fight comes. */
export const Working: Story = {};
