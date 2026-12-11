import type { Mark } from '../events';
import { PlotFrame } from '../PlotFrame/PlotFrame';
import * as styles from './UptimeRow.css';
import { useUptimeRow } from './UptimeRow.hooks';

export type UptimeRowProps = {
  /** What it is: "Galvanized Hell". */
  readonly label: string;
  /** The stretches it was on, each with its stacks as a share of its most (0.5 at 2 of 4), and the stacks in words. */
  readonly spans: readonly {
    readonly t: number;
    readonly until: number;
    readonly share: number;
    readonly text?: string;
  }[];
  /** Where it was refreshed while up. */
  readonly notches?: readonly number[];
  /** Where the plot starts, if not at the run's start: a window's. */
  readonly start?: number;
  /** The fight's length in seconds, or the window's end. */
  readonly end: number;
  readonly marks?: readonly Mark[];
};

/** A buff over time: a band while it was up, its stacks on it, a notch where it was refreshed, and its uptime. */
export const UptimeRow = (props: UptimeRowProps) => {
  const { cells, notches, uptime, summary } = useUptimeRow(props);
  return (
    <PlotFrame
      label={props.label}
      side={uptime}
      size="lane"
      start={props.start ?? 0}
      end={props.end}
      {...(props.marks && { marks: props.marks })}
    >
      <div role="img" aria-label={summary} className={styles.lane}>
        {cells.map(({ key, text, style }) => (
          <span key={key} className={styles.cell} style={style}>
            {text}
          </span>
        ))}
        {notches.map(({ key, style }) => (
          <span key={key} className={styles.notch} style={style} />
        ))}
      </div>
    </PlotFrame>
  );
};
