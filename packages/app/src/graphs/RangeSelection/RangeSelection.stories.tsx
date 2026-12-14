import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { GUN_WORDS } from '@/format/attackWords';
import { felarx } from '@/testing/fight';
import { library } from '@/testing/library';
import { barsOf } from '@/sample/bars';
import { theme } from '@/theme/Theme.css';

import { BarSeries } from '../BarSeries/BarSeries';
import { PlotFrame } from '../PlotFrame/PlotFrame';
import type { Range } from '../time';
import { TimeAxis } from '../TimeAxis/TimeAxis';
import { RangeSelection } from './RangeSelection';

const { fight } = felarx;
const end = fight.lasted;
const bars = barsOf(fight, {
  series: ['crits', 'dot'],
  library,
  words: GUN_WORDS,
});

/** A range dragged on the damage, framed with a handle at each edge. */
const Picking = ({ initial }: { readonly initial?: Range }) => {
  const [range, setRange] = useState(initial);
  const [selected, setSelected] = useState<string>();
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: theme.space[3] }}>
      <PlotFrame label="Damage" end={end}>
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
