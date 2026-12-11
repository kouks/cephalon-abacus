import type { Meta, StoryObj } from '@storybook/react-vite';
import { userEvent, within } from 'storybook/test';

import { buffLanesOf } from '@/sample/lanes';
import { readingAt } from '@/sample/reading';
import { felarxMedianRun as fight } from '@/testing/runs';

import { UptimeRow } from '../UptimeRow/UptimeRow';
import { TimeCursor } from './TimeCursor';

const buffs = buffLanesOf(fight);

const meta = {
  title: 'Graphs/TimeCursor',
  component: TimeCursor,
  args: {
    end: fight.lasted,
    readingAt: (t: number) => readingAt({ buffs }, t),
    children: buffs.map(({ key, label, spans, notches }) => (
      <UptimeRow key={key} {...{ label, spans, notches }} end={fight.lasted} />
    )),
  },
} satisfies Meta<typeof TimeCursor>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Over the Galvanized rows: move the pointer across them to read both. */
export const Default: Story = {};

/** By keyboard: the cursor a slider, 3 s in by its arrows. */
export const ByKeyboard: Story = {
  play: async ({ canvasElement }) => {
    const slider = within(canvasElement).getByRole('slider', { name: 'Time' });
    slider.focus();
    for (let step = 0; step < 30; step += 1) await userEvent.keyboard('{ArrowRight}');
  },
};
