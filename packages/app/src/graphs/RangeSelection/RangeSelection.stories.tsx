import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { felarx } from '@/testing/fight';
import { library } from '@/testing/library';
import { barsOf } from '@/sample/bars';
import { tracedOf } from '@/sample/lines';
import { theme } from '@/theme/Theme.css';

import { BarSeries } from '../BarSeries/BarSeries';
import { LineSeries } from '../LineSeries/LineSeries';
import { PlotFrame } from '../PlotFrame/PlotFrame';
import type { Range } from '../time';
import { TimeAxis } from '../TimeAxis/TimeAxis';
import { RangeSelection } from './RangeSelection';

const { fight } = felarx;
const end = fight.lasted;
const bars = barsOf(fight, { series: ['crits', 'dot'], library });
const gauge = tracedOf(fight, ({ incarnon }) => incarnon?.charge);
const gaugeMost = Math.max(...gauge.map(({ value }) => value));

/** A range dragged on the damage, shown as a band through the gauge too. */
const Picking = ({ initial }: { readonly initial?: Range }) => {
  const [range, setRange] = useState(initial);
  const [selected, setSelected] = useState<string>();
  const marks =
    range === undefined ? [] : [{ id: 'range', t: range.from, until: range.until, isRange: true }];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: theme.space[3] }}>
      <PlotFrame label="Damage" end={end} marks={marks}>
        <RangeSelection label="Time range" end={end} {...(range && { range })} onChange={setRange}>
          <BarSeries
            label="Damage"
            bars={bars}
            end={end}
            {...(selected !== undefined && { selected })}
            onSelect={setSelected}
          />
        </RangeSelection>
      </PlotFrame>
      <PlotFrame label="Incarnon gauge" size="short" end={end} marks={marks}>
        <LineSeries points={gauge} end={end} most={gaugeMost} color={theme.color.accent.base} />
      </PlotFrame>
      <TimeAxis end={end} />
    </div>
  );
};

const meta = {
  title: 'Graphs/RangeSelection',
  component: RangeSelection,
  args: { label: 'Time range', end, onChange: () => undefined, children: null },
  render: () => <Picking />,
} satisfies Meta<typeof RangeSelection>;

export default meta;

type Story = StoryObj<typeof meta>;

/** No range yet: drag across the damage, or tab to its edges. */
export const WholeFight: Story = {};

/** The Incarnon form's first seconds picked. */
export const Picked: Story = { render: () => <Picking initial={{ from: 1.7, until: 5.2 }} /> };
