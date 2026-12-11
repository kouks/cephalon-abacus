import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';

import { shotPanelOf } from '@/testing/breakdowns';
import { felarxExpected, felarxMedianRun } from '@/testing/runs';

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

/** The last group picked: its factors and its totals in place of the first's. */
export const LastPicked: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const cards = await canvas.findAllByRole('radio');
    const last = cards.at(-1);
    if (last === undefined) return;
    await userEvent.click(last);
    await expect(last).toBeChecked();
  },
};

/** The Felarx fight in expected value: a pellet on each part it may hit, as likely as each. */
export const Expected: Story = { args: shotPanelOf(felarxExpected, 1).breakdown };
