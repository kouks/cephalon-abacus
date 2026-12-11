import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn } from 'storybook/test';

import { EVENT_KINDS, type EventKind } from '@/graphs/events';
import type { Range } from '@/graphs/time';
import { DEFAULT_GRAPHS, type Graph, TEMPLATES } from '@/sample/layout';
import { felarx } from '@/testing/fight';
import { library } from '@/testing/library';
import { clemMedianRun, felarxExpected } from '@/testing/runs';

import { GraphsView, type GraphsViewProps } from './GraphsView';

/** The view with its window, graphs and events kept as the player changes them. */
const Stateful = (props: GraphsViewProps) => {
  const [window, setWindow] = useState<Range | undefined>(props.window);
  const [graphs, setGraphs] = useState(props.graphs);
  const [shown, setShown] = useState(props.shown);
  const [selected, setSelected] = useState<string>();
  return (
    <GraphsView
      {...props}
      {...(window && { window })}
      onWindow={setWindow}
      graphs={graphs}
      onGraphs={setGraphs}
      shown={shown}
      onToggleKind={(kind, isShown) =>
        setShown(isShown ? [...shown, kind] : shown.filter((each) => each !== kind))
      }
      {...(selected !== undefined && { selected })}
      onSelect={setSelected}
    />
  );
};

const meta = {
  title: 'Shell/GraphsView',
  component: GraphsView,
  args: {
    fight: felarx.fight,
    library,
    graphs: DEFAULT_GRAPHS,
    shown: Object.keys(EVENT_KINDS) as EventKind[],
    onWindow: fn(),
    onGraphs: fn(),
    onToggleKind: fn(),
    onSelect: fn(),
  },
  render: (args) => <Stateful {...args} />,
} satisfies Meta<typeof GraphsView>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Felarx at a level 70 Heavy Gunner: damage and DoT, its Incarnon form and the kill. */
export const Default: Story = {};

/** A window of 2 s, from the overview: the graphs and the axis show it alone, in finer bars. */
export const Windowed: Story = { args: { window: { from: 2, until: 4 } } };

/** Every template on that the run has a series of. */
export const EveryGraph: Story = { args: { graphs: TEMPLATES } };

/** Clem lives through 20 s: the run ends with it alive. */
export const Lived: Story = { args: { fight: clemMedianRun } };

/** In expected value, each hit a mix of the crit tiers, so a bar counts no pellets by tier. */
export const ExpectedValue: Story = { args: { fight: felarxExpected } };

/** A graph the player put together, its toggle beside the templates'. */
export const CustomGraph: Story = {
  args: {
    graphs: [
      ...DEFAULT_GRAPHS,
      { id: 'custom', title: 'Crits and armor', series: ['crits', 'armor'] },
    ] as readonly Graph[],
  },
};

/** No graph on: the toggles turn one on. */
export const NoGraphs: Story = { args: { graphs: [] as readonly Graph[] } };
