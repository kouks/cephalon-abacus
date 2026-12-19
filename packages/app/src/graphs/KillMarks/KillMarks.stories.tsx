import type { Meta, StoryObj } from '@storybook/react-vite';

import { must } from '@abacus/data/assert';

import { killsOf } from '@/sample/kills';
import { groupMedianRun } from '@/testing/groupRuns';
import { library } from '@/testing/library';

import { PlotFrame } from '../PlotFrame/PlotFrame';
import { KillMarks } from './KillMarks';

const kills = must(killsOf(groupMedianRun, library), 'It fought a group');

const meta = {
  title: 'Graphs/KillMarks',
  component: KillMarks,
  args: { kills, end: groupMedianRun.lasted },
  render: (args) => (
    <PlotFrame label="Kills" size="strip" end={args.end}>
      <KillMarks {...args} />
    </PlotFrame>
  ),
} satisfies Meta<typeof KillMarks>;

export default meta;

type Story = StoryObj<typeof meta>;

/** 17 kills of a group, several at once where one shot kills them. Hover one, or focus the lane and use the arrows. */
export const Kills: Story = {};

/** A window of the run, with the kills in it alone. */
export const Window: Story = { args: { start: 6, end: 8 } };
