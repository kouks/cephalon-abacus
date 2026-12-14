import type { Meta, StoryObj } from '@storybook/react-vite';

import { GUN_WORDS } from '@/format/attackWords';
import { lanesOf, shownLanes } from '@/sample/timelineLanes';
import { library } from '@/testing/library';
import { felarxMedianRun as fight } from '@/testing/runs';

import { TimelineLanes } from './TimelineLanes';

const lanes = lanesOf(fight, library, { weapon: 'Felarx', words: GUN_WORDS });

const meta = {
  title: 'Shell/TimelineLanes',
  component: TimelineLanes,
  args: {
    lanes: shownLanes(lanes, ['weapon', 'buffs', 'debuffs', 'layers']),
    start: 0,
    end: fight.lasted,
    marks: [],
  },
} satisfies Meta<typeof TimelineLanes>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Every group, each under its head. */
export const Every: Story = {};

/** The weapon and its layers alone. */
export const WeaponAndLayers: Story = { args: { lanes: shownLanes(lanes, ['weapon', 'layers']) } };
