import type { Meta, StoryObj } from '@storybook/react-vite';

import { must } from '@abacus/data/assert';

import { targetLaneOf } from '@/sample/kills';
import { groupMedianRun } from '@/testing/groupRuns';
import { library } from '@/testing/library';

import { TargetLane } from './TargetLane';

const meta = {
  title: 'Graphs/TargetLane',
  component: TargetLane,
  args: {
    ...must(targetLaneOf(groupMedianRun, library), 'It fought a group'),
    end: groupMedianRun.lasted,
  },
} satisfies Meta<typeof TargetLane>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A group's targets: each box named where the name fits, then by its mark alone, then bare. */
export const Targets: Story = {};

/** A window of the run, where the boxes have room for their names. */
export const Window: Story = { args: { start: 6, end: 8 } };
