import type { ReactNode } from 'react';

import type { Library } from '@abacus/data/load/library';
import type { SimulationResult } from '@abacus/engine';

import type { AttackWords } from '@/format/attackWords';
import { Button } from '@/ui/Button/Button';
import { heading, summary as summaryClass } from '@/ui/Fold.css';
import { Loading } from '@/ui/Loading/Loading';
import { defined } from '@/ui/props';
import { SegmentedControl } from '@/ui/SegmentedControl/SegmentedControl';
import { Select } from '@/ui/Select/Select';
import { Tabs } from '@/ui/Tabs/Tabs';

import { EnemiesView } from '../EnemiesView/EnemiesView';
import { EventsView } from '../EventsView/EventsView';
import { GraphsView } from '../GraphsView/GraphsView';
import { TimelineView } from '../TimelineView/TimelineView';
import { ShortNumber } from '@/graphs/ShortNumber/ShortNumber';
import * as styles from './SampleRunSection.css';
import { useSampleRunSection } from './SampleRunSection.hooks';

export type SampleRunSectionProps = {
  readonly library: Library;
  /** The weapon's name, its timeline lane's: "Felarx". */
  readonly weapon: string;
  /** The weapon's words for its shots and pellets: a melee weapon's swings and hits (ABA-384). */
  readonly words: AttackWords;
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

type Section = ReturnType<typeof useSampleRunSection>;
type Body = NonNullable<Section['body']>;

/** The window the views share: a Select, its length, damage and DPS, and the way back to the whole run. */
const WindowBar = ({ options, value, onChange, words, reset }: Body['window']) => (
  <div className={styles.window}>
    <span className={styles.muted} aria-hidden>
      Window
    </span>
    <Select
      label="Window"
      isLabelHidden
      size="sm"
      options={options}
      value={value}
      onChange={onChange}
    />
    <span className={styles.figures} aria-live="polite">
      {words.map(({ value: figure, unit }) => (
        <span key={unit}>
          <strong className={styles.figure}>
            <ShortNumber>{figure}</ShortNumber>
          </strong>{' '}
          <span className={styles.muted}>{unit}</span>
        </span>
      ))}
    </span>
    {reset !== undefined && (
      <Button icon="reset" variant="secondary" size="sm" {...reset}>
        Whole run
      </Button>
    )}
  </div>
);

/** A view at the width its graphs need, scrolling sideways on a narrower screen. */
const Scroll = ({ view }: { readonly view: ReactNode }) => (
  <div className={styles.scroll}>{view}</div>
);

/** The run's views, a group's enemies the last of them. */
const tabsOf = ({ graphs, timeline, events, enemies }: Body) => [
  {
    ...{ id: 'graphs', label: 'Graphs', count: graphs.count },
    content: <Scroll view={<GraphsView {...graphs.view} />} />,
  },
  {
    ...{ id: 'timeline', label: 'Timeline', count: timeline.count },
    content: <Scroll view={<TimelineView {...timeline.view} />} />,
  },
  {
    ...{ id: 'events', label: 'Events', count: events.count },
    content: <Scroll view={<EventsView {...events.view} />} />,
  },
  ...(enemies === undefined
    ? []
    : [
        {
          ...{ id: 'enemies', label: 'Enemies', count: enemies.count },
          content: <Scroll view={<EnemiesView {...enemies.view} />} />,
        },
      ]),
];

type HeaderProps = Pick<SampleRunSectionProps, 'title' | 'picker'> & {
  readonly section: Omit<Section, 'body'>;
};

/** "Run 57", what it was, and the cards that pick the run. */
const Header = ({ title, picker, section }: HeaderProps) => (
  <header className={styles.header}>
    <h2 id={section.headingId} className={heading}>
      {title}
    </h2>
    {section.summary !== undefined && <span className={summaryClass}>{section.summary}</span>}
    {picker !== undefined && (
      <div className={styles.actions}>
        <SegmentedControl {...picker} />
      </div>
    )}
  </header>
);

/** One run of the fight, in full, in views that share a window: graphs, a timeline, its events and a group's enemies. */
export const SampleRunSection = (props: SampleRunSectionProps) => {
  const { body, ...section } = useSampleRunSection(props);
  return (
    <section aria-labelledby={section.headingId} className={styles.section}>
      <Header {...defined({ picker: props.picker })} title={props.title} section={section} />
      {body === undefined ? (
        <Loading label="Running the sample run" lines={3} />
      ) : (
        <div aria-busy={props.isStale}>
          <Tabs
            label="Views of the run"
            actions={<WindowBar {...body.window} />}
            tabs={tabsOf(body)}
          />
        </div>
      )}
    </section>
  );
};
