import type { Meta, StoryObj } from '@storybook/react-vite';

import { shotPanelOf } from '@/testing/breakdowns';
import { felarxExpected, felarxMedianRun } from '@/testing/runs';

import { ShotInAll } from './ShotInAll';

const meta = {
  title: 'Breakdown/ShotInAll',
  component: ShotInAll,
  args: shotPanelOf(felarxMedianRun, 5).breakdown,
  decorators: [
    (Story) => (
      <div style={{ width: 360 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ShotInAll>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Shot 5 of the Felarx run: its damage by type, the Bleed it set off, and the Galvanized stacks as it fired. */
export const Drawn: Story = {};

/** In expected value: each status's procs as likely as they are. */
export const Expected: Story = { args: shotPanelOf(felarxExpected, 1).breakdown };
