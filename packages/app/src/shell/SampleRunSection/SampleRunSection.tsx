import type { Library } from '@abacus/data/load/library';
import type { SimulationResult } from '@abacus/engine';

import { BarSeries } from '@/graphs/BarSeries/BarSeries';
import { EventStrip } from '@/graphs/EventStrip/EventStrip';
import { GraphPanel } from '@/graphs/GraphPanel/GraphPanel';
import { GraphTable } from '@/graphs/GraphTable/GraphTable';
import { LineSeries } from '@/graphs/LineSeries/LineSeries';
import { PlotFrame } from '@/graphs/PlotFrame/PlotFrame';
import { RangeSelection } from '@/graphs/RangeSelection/RangeSelection';
import { TimeAxis } from '@/graphs/TimeAxis/TimeAxis';
import { UptimeRow } from '@/graphs/UptimeRow/UptimeRow';
import { Button } from '@/ui/Button/Button';
import { Loading } from '@/ui/Loading/Loading';
import { defined } from '@/ui/props';
import { heading, summary as summaryClass } from '@/ui/Fold.css';
import { SegmentedControl } from '@/ui/SegmentedControl/SegmentedControl';

import * as styles from './SampleRunSection.css';
import { useSampleRunSection } from './SampleRunSection.hooks';

export type SampleRunSectionProps = {
  readonly library: Library;
  /** "Run 38", or Expected fight. */
  readonly title: string;
  /** Which of the runs it is: "Median of 200 runs". */
  readonly pick?: string;
  /** The cards that pick the run, in Monte Carlo. */
  readonly picker?: Parameters<typeof SegmentedControl>[0];
  /** The run in full; absent while it is worked out. */
  readonly fight?: SimulationResult;
  /** Whether the run is for an older pick or scenario, while the engine works on this one. */
  readonly isStale?: boolean;
  /** Where the graphs are kept: the browser's storage unless it says. */
  readonly storage?: Pick<Storage, 'getItem' | 'setItem'>;
};

type Body = NonNullable<ReturnType<typeof useSampleRunSection>['body']>;
type View = Body['graphs'][number];

type PlotView = NonNullable<View['plot']>;

/** The bars' scale, top to 0, with each line named between. */
const Scale = ({ plot }: { readonly plot: PlotView }) => (
  <>
    <span>{plot.top}</span>
    <ul className={styles.legend} aria-label="Lines">
      {plot.legend.map(({ id, label, color, isDashed }) => (
        <li key={id} className={styles.key}>
          <span
            className={isDashed ? styles.dashed : styles.swatch}
            style={{ borderColor: color }}
            aria-hidden
          />
          {label}
        </li>
      ))}
    </ul>
    <span>0</span>
  </>
);

/** The bars and lines of a graph on one plot, its scale beside it, a drag across picking a range. */
const Plot = ({ plot, end, marks }: Pick<View, 'end' | 'marks'> & { readonly plot: PlotView }) => (
  <PlotFrame
    end={end}
    marks={marks}
    label={<Scale plot={plot} />}
    side={
      <>
        <span>{plot.side}</span>
        <span>{plot.side === '' ? '' : '0'}</span>
      </>
    }
  >
    <RangeSelection {...plot.range}>
      {plot.bars !== undefined && <BarSeries {...plot.bars} />}
      {plot.lines.map(({ id, ...line }) => (
        <LineSeries key={id} {...line} />
      ))}
    </RangeSelection>
  </PlotFrame>
);

/** A graph: its plot, its rows, the time under them, and its numbers as a table. */
const Graph = ({ view }: { readonly view: View }) => (
  <GraphPanel {...view.panel}>
    {view.plot !== undefined && <Plot plot={view.plot} end={view.end} marks={view.marks} />}
    {view.rows.map(({ key, ...row }) => (
      <UptimeRow key={key} {...row} end={view.end} marks={view.marks} />
    ))}
    {view.isEmpty && <p className={styles.note}>Nothing to draw in this run: add a series.</p>}
    {!view.isEmpty && <TimeAxis end={view.end} />}
    {view.plot !== undefined && <GraphTable {...view.plot.table} />}
  </GraphPanel>
);

type HeaderProps = Pick<SampleRunSectionProps, 'title' | 'picker'> & {
  readonly section: Omit<ReturnType<typeof useSampleRunSection>, 'body'>;
};

/** "Run 57", what it was, Clear range once a range is picked, and the cards that pick the run. */
const Header = ({ title, picker, section }: HeaderProps) => (
  <header className={styles.header}>
    <h2 id={section.headingId} className={heading}>
      {title}
    </h2>
    {section.summary !== undefined && <span className={summaryClass}>{section.summary}</span>}
    <div className={styles.actions}>
      {section.clear !== undefined && <Button {...section.clear}>Clear range</Button>}
      {picker !== undefined && <SegmentedControl {...picker} />}
    </div>
  </header>
);

/** One run of the fight, in full, as graphs on one time axis that the player lays out. */
export const SampleRunSection = (props: SampleRunSectionProps) => {
  const { body, ...section } = useSampleRunSection(props);
  return (
    <section aria-labelledby={section.headingId} className={styles.section}>
      <Header {...defined({ picker: props.picker })} title={props.title} section={section} />
      {body === undefined ? (
        <Loading label="Running the sample run" lines={3} />
      ) : (
        <div className={styles.body} aria-busy={props.isStale}>
          <p className={styles.note} aria-live="polite">
            {body.note}
            {body.picked !== undefined && <span className={styles.picked}>{body.picked}</span>}
          </p>
          <div className={styles.inset}>
            <EventStrip {...body.strip} />
          </div>
          {body.graphs.length === 0 && <p className={styles.note}>No graphs: add one.</p>}
          {body.graphs.map((view) => (
            <Graph key={view.key} view={view} />
          ))}
          <div className={styles.templates} role="group" aria-label="Add a graph">
            {body.templates.map(({ key, label, onPress }) => (
              <Button key={key} icon="plus" variant="secondary" onPress={onPress}>
                {label}
              </Button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
