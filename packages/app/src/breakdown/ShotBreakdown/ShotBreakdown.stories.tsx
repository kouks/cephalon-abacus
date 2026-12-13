import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';

import { must } from '@abacus/data/assert';

import { shotPanelOf } from '@/testing/breakdowns';
import { debilitateExpected, kohmRun } from '@/testing/hookRuns';
import { felarxExpected, felarxMedianRun } from '@/testing/runs';

import { tickGroupsOf } from '../ticks';
import { ShotBreakdown } from './ShotBreakdown';

const meta = {
  title: 'Breakdown/ShotBreakdown',
  component: ShotBreakdown,
  args: shotPanelOf(felarxMedianRun, 5).breakdown,
  decorators: [
    (Story) => (
      <div style={{ height: 680 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ShotBreakdown>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Shot 5 of the Felarx run: its pellets that landed alike, the first group's factors, and the shot in all. */
export const Drawn: Story = {};

/** Picks the last card whose name is as asked: a tick's says "a tick". */
const pickLast =
  (isTick: boolean): NonNullable<Story['play']> =>
  async ({ canvasElement }) => {
    const cards = await within(canvasElement).findAllByRole('radio');
    const last = cards.findLast((card) => card.ariaLabel?.includes(' a tick') === isTick);
    if (last === undefined) return;
    await userEvent.click(last);
    await expect(last).toBeChecked();
  };

/** The last group of pellets picked: its factors and its totals in place of the first's. */
export const LastPicked: Story = { play: pickLast(false) };

/** The first of the run's shots that set off a DoT, its last tick picked: the tick's factors. */
export const TickPicked: Story = {
  args: must(
    Array.from(
      { length: 12 },
      (_, index) => shotPanelOf(felarxMedianRun, index + 1).breakdown,
    ).find(({ pellets, nameOf }) => tickGroupsOf(pellets, nameOf).length > 0),
    'No shot set off a DoT',
  ),
  play: pickLast(true),
};

/** The Felarx fight in expected value: a pellet on each part it may hit, as likely as each. */
export const Expected: Story = { args: shotPanelOf(felarxExpected, 1).breakdown };

/**
 * Primary Debilitate at 10 Corrosive stacks, in expected value: the 0-damage extra hit it puts Toxin
 * or Electricity on beside the pellets, and the last tick picked, one off that extra hit, whose seed
 * counts faction again (T-110).
 */
export const DebilitateTick: Story = {
  args: shotPanelOf(debilitateExpected, 1).breakdown,
  play: pickLast(true),
};

/** A Kohm's first shot, which its spool fires as one pellet: the hook names itself as it fired. */
export const KohmShot: Story = { args: shotPanelOf(kohmRun, 1).breakdown };
