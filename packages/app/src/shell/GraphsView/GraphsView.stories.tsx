import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn } from 'storybook/test';

import { GUN_WORDS, MELEE_WORDS } from '@/format/attackWords';
import { EVENT_KINDS, type EventKind } from '@/graphs/events';
import type { Range } from '@/graphs/time';
import { DEFAULT_GRAPHS, DEFAULT_GROUP_GRAPHS, type Graph, TEMPLATES } from '@/sample/layout';
import type { Picked } from '@/sample/picks';
import { felarx, gram } from '@/testing/fight';
import { groupExpected, groupMedianRun } from '@/testing/groupRuns';
import { library } from '@/testing/library';
import { clemMedianRun, felarxExpected } from '@/testing/runs';

import { GraphsView, type GraphsViewProps } from './GraphsView';

/** The view with its window, graphs and events kept as the player changes them. */
const Stateful = (props: GraphsViewProps) => {
  const [window, setWindow] = useState<Range | undefined>(props.window);
  const [graphs, setGraphs] = useState(props.graphs);
  const [shown, setShown] = useState(props.shown);
  const [picked, setPicked] = useState<Picked | undefined>(props.picked);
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
      {...(picked !== undefined && { picked })}
      onPick={setPicked}
    />
  );
};

const meta = {
  title: 'Shell/GraphsView',
  component: GraphsView,
  args: {
    words: GUN_WORDS,
    fight: felarx.fight,
    library,
    graphs: DEFAULT_GRAPHS,
    shown: Object.keys(EVENT_KINDS) as EventKind[],
    onWindow: fn(),
    onGraphs: fn(),
    onToggleKind: fn(),
    onPick: fn(),
  },
  render: (args) => <Stateful {...args} />,
} satisfies Meta<typeof GraphsView>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Felarx at a level 70 Heavy Gunner: damage and DoT, its Incarnon form and the kill. */
export const Default: Story = {};

/** Shot 5 opened from its bar of the damage graph: its pellets, what it dealt, and the shots either side. */
export const ShotOpen: Story = { args: { picked: { graph: 'damage', bar: '', shot: 5 } } };

/** The same shot in expected value: each pellet a mix of crit tiers, its DoTs as likely procs. */
export const ShotInExpectedValue: Story = {
  args: { fight: felarxExpected, picked: { graph: 'damage', bar: '', shot: 5 } },
};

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

/** A melee run's Combo graph: Gram Prime's counter in hits, its multiplier in the legend (ABA-385). */
export const Combo: Story = {
  args: {
    fight: gram.fight,
    words: MELEE_WORDS,
    graphs: TEMPLATES.filter(({ id }) => id === 'combo' || id === 'damage'),
  },
};

/** A battle group: its kills and targets, what the target and the others took, and how many live (ABA-600). */
export const Group: Story = {
  args: { fight: groupMedianRun, graphs: DEFAULT_GROUP_GRAPHS },
};

/** A group in expected value, cleared: a flag where its last enemy dies. */
export const GroupCleared: Story = {
  args: { fight: groupExpected, graphs: DEFAULT_GROUP_GRAPHS },
};
