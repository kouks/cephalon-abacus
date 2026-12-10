import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { felarx } from '@/testing/fight';
import { library } from '@/testing/library';
import { barsOf } from '@/sample/bars';

import { BarSeries } from '../BarSeries/BarSeries';
import { PlotFrame } from '../PlotFrame/PlotFrame';
import { TimeAxis } from '../TimeAxis/TimeAxis';
import { GraphPanel } from './GraphPanel';

const end = felarx.fight.lasted;

const meta = {
  title: 'Graphs/GraphPanel',
  component: GraphPanel,
  args: {
    title: 'Damage',
    series: [{ id: 'damage', label: 'Damage by crit tier' }],
    addable: [
      { id: 'health', label: 'Health' },
      { id: 'gauge', label: 'Incarnon gauge' },
      { id: 'armor', label: 'Armor' },
    ],
    onRename: fn(),
    onAddSeries: fn(),
    onRemoveSeries: fn(),
    onMoveUp: fn(),
    onRemove: fn(),
    children: (
      <>
        <PlotFrame label="Damage" end={end}>
          <BarSeries
            label="Damage"
            bars={barsOf(felarx.fight, { series: ['crits', 'dot'], library })}
            end={end}
            onSelect={fn()}
          />
        </PlotFrame>
        <TimeAxis end={end} />
      </>
    ),
  },
} satisfies Meta<typeof GraphPanel>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The Felarx fight's damage, with series to add. */
export const Damage: Story = {};

/** The top graph: it can't move up. */
export const First: Story = { args: { isFirst: true } };

/** Every series on: adding says why it can't. */
export const EverySeries: Story = { args: { addable: [] } };
