import type { Library } from '@abacus/data/load/library';
import type { SimulationResult } from '@abacus/engine';

import { ShotPanel } from '@/breakdown/ShotPanel/ShotPanel';
import { BarSeries } from '@/graphs/BarSeries/BarSeries';
import { DealtTable } from '@/graphs/DealtTable/DealtTable';
import type { EventKind } from '@/graphs/events';
import { EventStrip } from '@/graphs/EventStrip/EventStrip';
import { GraphDialog } from '@/graphs/GraphDialog/GraphDialog';
import { GraphRow } from '@/graphs/GraphRow/GraphRow';
import { GraphTable } from '@/graphs/GraphTable/GraphTable';
import { LineSeries } from '@/graphs/LineSeries/LineSeries';
import { PlotFrame } from '@/graphs/PlotFrame/PlotFrame';
import { RangeSelection } from '@/graphs/RangeSelection/RangeSelection';
import type { Range } from '@/graphs/time';
import { TimeAxis } from '@/graphs/TimeAxis/TimeAxis';
import type { Graph } from '@/sample/layout';
import type { Picked } from '@/sample/picks';
import { subhead } from '@/ui/Band.css';
import { Button } from '@/ui/Button/Button';
import { Icon } from '@/ui/Icon/Icon';
import { SegmentedControl } from '@/ui/SegmentedControl/SegmentedControl';
import { ToggleButton } from '@/ui/ToggleButton/ToggleButton';

import * as styles from './GraphsView.css';
import { useGraphsView } from './GraphsView.hooks';

export type GraphsViewProps = {
  readonly fight: SimulationResult;
  readonly library: Library;
  /** The stretch the graphs show: the whole run where absent. */
  readonly window?: Range;
  readonly onWindow: (window: Range | undefined) => void;
  /** The graphs as the player laid them out. */
  readonly graphs: readonly Graph[];
  readonly onGraphs: (graphs: readonly Graph[]) => void;
  /** The kinds of event shown, in the lane and through every graph. */
  readonly shown: readonly EventKind[];
  readonly onToggleKind: (kind: EventKind, isShown: boolean) => void;
  /** The bar picked on a graph, and the shot opened from it under the graph. */
  readonly picked?: Picked;
  readonly onPick: (picked: Picked | undefined) => void;
};

type View = ReturnType<typeof useGraphsView>;

/** The whole run in small, a drag across it picking the window, and the way back to the whole run. */
const Overview = ({ overview }: Pick<View, 'overview'>) => (
  <PlotFrame
    size="short"
    end={overview.end}
    marks={overview.marks}
    label={
      <span className={styles.title}>
        <span className={subhead}>Overview</span>
        Drag to pick a window
      </span>
    }
    side={
      overview.reset && (
        <Button icon="reset" label="Show the whole run" variant="ghost" {...overview.reset} />
      )
    }
  >
    <RangeSelection {...overview.range}>
      <BarSeries {...overview.bars} />
    </RangeSelection>
  </PlotFrame>
);

/** A toggle for each graph to show, and a button that puts one together. */
const Toggles = ({ toggles, onCustom }: Pick<View, 'toggles' | 'onCustom'>) => (
  <div className={styles.toggles} role="group" aria-label="Graphs shown">
    <span className={subhead} aria-hidden>
      Graphs
    </span>
    <div className={styles.list}>
      {toggles.map(({ id, label, isSelected, onChange }) => (
        <ToggleButton key={id} isSelected={isSelected} onChange={onChange}>
          <Icon name={isSelected ? 'check' : 'plus'} />
          {label}
        </ToggleButton>
      ))}
      <span className={styles.end}>
        <Button icon="plus" variant="secondary" onPress={onCustom}>
          Custom graph
        </Button>
      </span>
    </div>
  </div>
);

/** What the window dealt, split as the player picks. */
const Dealt = ({ dealt }: Pick<View, 'dealt'>) => (
  <section className={styles.dealt} aria-labelledby={dealt.headingId}>
    <div className={styles.dealtHead}>
      <h3 id={dealt.headingId} className={subhead}>
        What it dealt
      </h3>
      <span className={styles.words}>{dealt.words}</span>
      <span className={styles.end}>
        <SegmentedControl {...dealt.split} />
      </span>
    </div>
    <DealtTable key={dealt.split.value} {...dealt.table} />
  </section>
);

/**
 * The run as graphs on one time axis: the whole run in small to pick a window, the graphs to turn
 * on, the events lane, each graph in the window, a shot opened from a bar under its graph, and the
 * axis; what the window dealt; each graph's numbers as a table.
 */
export const GraphsView = (props: GraphsViewProps) => {
  const { overview, toggles, onCustom, lane, graphs, axis, dealt, dialog } = useGraphsView(props);
  return (
    <div className={styles.view}>
      <Overview overview={overview} />
      <Toggles toggles={toggles} onCustom={onCustom} />
      <EventStrip {...lane} />
      {graphs.length === 0 && <p className={styles.note}>No graphs: turn one on.</p>}
      {graphs.flatMap(({ key, row, bars, lines, panel }) => [
        <GraphRow key={key} {...row}>
          {bars !== undefined && <BarSeries {...bars} />}
          {lines.map(({ id, ...line }) => (
            <LineSeries key={id} {...line} />
          ))}
        </GraphRow>,
        panel && <ShotPanel key={`${key}-shot`} {...panel} />,
      ])}
      <TimeAxis {...axis} />
      <Dealt dealt={dealt} />
      <div className={styles.tables}>
        {graphs.map(({ key, table }) => (
          <GraphTable key={key} {...table} />
        ))}
      </div>
      <GraphDialog {...dialog} />
    </div>
  );
};
