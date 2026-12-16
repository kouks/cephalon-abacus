import type { Meta, StoryObj } from '@storybook/react-vite';

import { engineNow } from '@/testing/engine';
import { felarxFight } from '@/testing/fight';
import { library } from '@/testing/library';
import { clemFight, clemRuns, felarxExpected, felarxRuns } from '@/testing/runs';
import { memoryStorage } from '@/testing/storage';

import { Analysis } from './Analysis';

const scenario = { ...felarxFight, runs: 200 };

const meta = {
  title: 'Shell/Analysis',
  component: Analysis,
  args: {
    engine: engineNow,
    library,
    scenario,
    tab: '1',
    fight: felarxRuns,
    fightScenario: scenario,
  },
  render: (args) => <Analysis {...args} storage={memoryStorage()} />,
} satisfies Meta<typeof Analysis>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Felarx's 200 runs, all killed, and the one picked fought again in full: pick another to draw it. */
export const AllKilled: Story = {};

/** Clem outlives every run: the runs by DPS, and the cards by damage. */
export const NoneKilled: Story = {
  args: { scenario: clemFight, fight: clemRuns, fightScenario: clemFight },
};

/** The one fight in expected value: single numbers, and no run to pick. */
export const ExpectedValue: Story = {
  args: {
    scenario: { ...felarxFight, mode: 'expected' },
    fight: felarxExpected,
    fightScenario: { ...felarxFight, mode: 'expected' },
  },
};
