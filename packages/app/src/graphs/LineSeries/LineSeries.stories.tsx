import type { Meta, StoryObj } from '@storybook/react-vite';

import { felarx } from '@/testing/fight';
import { must } from '@abacus/data/assert';

import { linesOf, tracedOf } from '@/sample/lines';
import { theme } from '@/theme/Theme.css';

import { PlotFrame } from '../PlotFrame/PlotFrame';
import { LineSeries } from './LineSeries';

const end = felarx.fight.lasted;
const health = must(linesOf(felarx.fight, ['health'])[0], 'Felarx deals damage');
const gauge = tracedOf(felarx.fight, ({ incarnon }) => incarnon?.charge);

const meta = {
  title: 'Graphs/LineSeries',
  component: LineSeries,
  args: { points: health.points, end, most: health.most, color: theme.color.text.primary },
  render: (args) => (
    <PlotFrame end={end} label="Health" size="short">
      <LineSeries {...args} />
    </PlotFrame>
  ),
} satisfies Meta<typeof LineSeries>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The Heavy Gunner's layers going down to its death. */
export const Health: Story = {};

/** Felarx's Incarnon gauge filling on headshots, dashed. */
export const Gauge: Story = {
  args: {
    points: gauge,
    most: Math.max(...gauge.map(({ value }) => value)),
    color: theme.color.accent.base,
    isDashed: true,
  },
};
