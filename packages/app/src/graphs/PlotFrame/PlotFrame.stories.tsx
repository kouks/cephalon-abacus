import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { GUN_WORDS } from '@/format/attackWords';
import { formatDamage, formatStat } from '@/format/numbers';
import { must } from '@abacus/data/assert';

import { barsOf } from '@/sample/bars';
import { eventsOf } from '@/sample/events';
import { linesOf, tracedOf } from '@/sample/lines';
import { buffLanesOf } from '@/sample/lanes';
import { felarx } from '@/testing/fight';
import { library } from '@/testing/library';
import { theme } from '@/theme/Theme.css';

import { BarSeries } from '../BarSeries/BarSeries';
import { EventStrip } from '../EventStrip/EventStrip';
import { type EventKind, marksOf } from '../events';
import { GraphTable } from '../GraphTable/GraphTable';
import { LineSeries } from '../LineSeries/LineSeries';
import { TimeAxis } from '../TimeAxis/TimeAxis';
import { UptimeRow } from '../UptimeRow/UptimeRow';
import { PlotFrame } from './PlotFrame';

const { fight } = felarx;
const end = fight.lasted;
const bars = barsOf(fight, {
  series: ['crits', 'dot'],
  library,
  words: GUN_WORDS,
});
const health = must(linesOf(fight, ['health'])[0], 'Felarx deals damage');
const gauge = tracedOf(fight, ({ incarnon }) => incarnon?.charge);
const armor = tracedOf(fight, (hit) => hit.armor);
const events = eventsOf(fight);
const most = (points: readonly { readonly value: number }[]) =>
  Math.max(...points.map(({ value }) => value));

type Marks = { readonly marks: ReturnType<typeof marksOf> };

const DamageGraph = ({ marks }: Marks) => {
  const [selected, setSelected] = useState<string>();
  return (
    <PlotFrame
      label={
        <>
          <span>{formatDamage(most(health.points))}</span>
          <span>0</span>
        </>
      }
      side="Health"
      end={end}
      marks={marks}
    >
      <BarSeries
        label="Damage"
        bars={bars}
        end={end}
        {...(selected !== undefined && { selected })}
        onSelect={setSelected}
      />
      <LineSeries
        points={health.points}
        end={end}
        most={health.most}
        color={theme.color.text.primary}
        isDashed
      />
    </PlotFrame>
  );
};

const LineGraph = ({
  marks,
  name,
  points,
}: Marks & {
  readonly name: string;
  readonly points: readonly { readonly t: number; readonly value: number }[];
}) => (
  <PlotFrame
    label={
      <>
        <span>{name}</span>
        <span>{formatStat(most(points))}</span>
      </>
    }
    size="short"
    end={end}
    marks={marks}
  >
    <LineSeries points={points} end={end} most={most(points)} color={theme.color.accent.base} />
  </PlotFrame>
);

/** Every graph of the sample run, on one time axis, with the events drawn through them all. */
const SampleRun = () => {
  const [shown, setShown] = useState<readonly EventKind[]>(['reload', 'incarnon', 'death']);
  const marks = marksOf(events, shown);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: theme.space[3] }}>
      <EventStrip
        events={events}
        end={end}
        shown={shown}
        onToggle={(kind, isShown) =>
          setShown(isShown ? [...shown, kind] : shown.filter((k) => k !== kind))
        }
      />
      <DamageGraph marks={marks} />
      <LineGraph marks={marks} name="Incarnon gauge" points={gauge} />
      <LineGraph marks={marks} name="Armor" points={armor} />
      {buffLanesOf(fight).map(({ key, label, spans, notches }) => (
        <UptimeRow key={key} {...{ label, spans, notches, end, marks }} />
      ))}
      <TimeAxis end={end} />
      <GraphTable
        caption="Damage"
        columns={['From', 'Direct', 'DoT']}
        rows={bars.map(({ t, segments }) => [
          `${formatStat(t)} s`,
          formatDamage(
            segments.filter(({ key }) => key !== 'dot').reduce((sum, { value }) => sum + value, 0),
          ),
          formatDamage(segments.find(({ key }) => key === 'dot')?.value ?? 0),
        ])}
      />
    </div>
  );
};

const meta = {
  title: 'Graphs/PlotFrame',
  component: PlotFrame,
  args: { end, label: 'Label', side: 'Value' },
} satisfies Meta<typeof PlotFrame>;

export default meta;

type Story = StoryObj<typeof meta>;

/** An empty frame: its label, plot and value columns. */
export const Empty: Story = {};

/** With the fight's events as lines and bands. */
export const WithMarks: Story = {
  args: { marks: marksOf(events, ['reload', 'incarnon', 'death']) },
};

/** Felarx at a level 70 Heavy Gunner, from `simulate`: every graph stacked, lined up on one axis. */
export const Stacked: Story = { render: () => <SampleRun /> };
