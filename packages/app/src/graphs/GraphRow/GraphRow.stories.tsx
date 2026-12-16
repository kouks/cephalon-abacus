import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { must } from '@abacus/data/assert';

import { GUN_WORDS } from '@/format/attackWords';
import { graphViewOf, shownIn } from '@/sample/graphView';
import { CUSTOM, type Graph, TEMPLATES } from '@/sample/layout';
import { felarx, fightOf } from '@/testing/fight';
import { library } from '@/testing/library';
import { scenarioOf } from '@/testing/scenario';

import { BarSeries } from '../BarSeries/BarSeries';
import { LineSeries } from '../LineSeries/LineSeries';
import { TimeAxis } from '../TimeAxis/TimeAxis';
import { GraphRow } from './GraphRow';

/** Gram Prime swinging at the neutral dummy for 30 s, its combo climbing. */
const gram = fightOf({
  ...scenarioOf({ weaponId: 'gram-prime' }),
  duration: 30,
  mode: 'montecarlo',
  runs: 1,
});

/** A template's graph of a fight, as the Graphs view draws it, in a window or whole. */
const rowOf = (
  which: number | Graph,
  window?: { from: number; until: number },
  fight = felarx.fight,
) => {
  const graph =
    typeof which === 'number' ? must(TEMPLATES[which], `No template ${String(which)}`) : which;
  const context = {
    fight,
    library,
    words: GUN_WORDS,
    marks: [],
    window,
    selected: undefined,
    onSelect: fn(),
  };
  const { bars, lines, legend, scale, side } = graphViewOf(graph, context);
  return {
    title: graph.title,
    legend,
    scale,
    side,
    ...shownIn(window, fight.lasted),
    children: (
      <>
        {bars !== undefined && <BarSeries {...bars} />}
        {lines.map(({ id, ...line }) => (
          <LineSeries key={id} {...line} />
        ))}
      </>
    ),
  };
};

const meta = {
  title: 'Graphs/GraphRow',
  component: GraphRow,
  args: {
    ...rowOf(0),
    series: [
      { id: 'crits', label: 'Direct by crit tier', isShown: true },
      { id: 'types', label: 'Direct by damage type', isShown: false },
      { id: 'dot', label: 'DoT by status', isShown: false },
      { id: 'health', label: 'Health', isShown: true },
    ],
    onRename: fn(),
    onToggleSeries: fn(),
    onMoveUp: fn(),
    onMoveDown: fn(),
    onRemove: fn(),
  },
  render: (args) => (
    <>
      <GraphRow {...args} />
      <TimeAxis start={args.start ?? 0} end={args.end} />
    </>
  ),
} satisfies Meta<typeof GraphRow>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The Felarx fight's direct damage by crit tier, and the enemy's health; hover a bar for its tooltip. */
export const Damage: Story = {};

/** The same, in a window of 2 s: finer bars, and the legend's values only the window's. */
export const Windowed: Story = { args: rowOf(0, { from: 1, until: 3 }) };

/** DoT by status, hatched, its status's mark naming it. */
export const DoT: Story = { args: { ...rowOf(1), isLast: true } };

/** Direct damage by type, each in the colour of the status it procs. */
export const ByType: Story = { args: { ...rowOf(2), isFirst: true } };

/** The Heavy Gunner's layers: its armor and health, each line to its own scale. */
export const Layers: Story = { args: rowOf(3) };

/** Felarx's Incarnon gauge. */
export const IncarnonGauge: Story = { args: rowOf(4) };

/** Gram Prime's combo multiplier. */
export const Combo: Story = { args: rowOf(5, undefined, gram.fight) };

/** A legend taller than the plot, which grows to it, so its scales stay on it (ABA-474). */
export const LongLegend: Story = {
  args: rowOf({ ...CUSTOM, series: ['types', 'dot', 'overguard', 'shield', 'armor', 'health'] }),
};
