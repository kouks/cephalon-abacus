import type { Meta, StoryObj } from '@storybook/react-vite';

import { engineNow } from '@/testing/engine';
import { felarxFight } from '@/testing/fight';
import { library } from '@/testing/library';
import { felarxRuns } from '@/testing/runs';
import { memoryStorage } from '@/testing/storage';

import { Analysis } from './Analysis';

const scenario = { ...felarxFight, runs: 200 };

const meta = {
  title: 'Shell/Analysis',
  component: Analysis,
  args: { engine: engineNow, library, scenario, fight: felarxRuns, fightScenario: scenario },
  render: (args) => <Analysis {...args} storage={memoryStorage()} />,
} satisfies Meta<typeof Analysis>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Felarx's 200 runs, and the one picked fought again in full: pick another to draw it. */
export const MonteCarlo: Story = {};
