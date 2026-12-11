import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { felarx } from '@/testing/fight';
import { library } from '@/testing/library';

import { RunOverview } from './RunOverview';

const meta = {
  title: 'Shell/RunOverview',
  component: RunOverview,
  args: { fight: felarx.fight, library, marks: [], onWindow: fn() },
} satisfies Meta<typeof RunOverview>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The whole run: drag across it to pick a window. */
export const WholeRun: Story = {};

/** A window picked, a band over the run, and the button back to the whole run. */
export const Window: Story = { args: { window: { from: 6, until: 12 } } };
