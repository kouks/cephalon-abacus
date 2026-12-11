import type { Mark } from '../events';
import { PlotFrame } from '../PlotFrame/PlotFrame';
import * as styles from './UptimeRow.css';
import { useUptimeRow } from './UptimeRow.hooks';

export type UptimeRowProps = {
  /** What it is: "Galvanized Hell". */
  readonly label: string;
  /** The stretches it was on, each with its stacks as a share of its most: 0.5 at 2 of 4. */
  readonly spans: readonly { readonly t: number; readonly until: number; readonly share: number }[];
  /** Where the plot starts, if not at the run's start: a window's. */
  readonly start?: number;
  /** The fight's length in seconds, or the window's end. */
  readonly end: number;
  readonly marks?: readonly Mark[];
};

/** A buff or status over time: a cell where it was on, as tall as its stacks, and its uptime. */
export const UptimeRow = (props: UptimeRowProps) => {
  const { cells, uptime } = useUptimeRow(props);
  return (
    <PlotFrame
      label={props.label}
      side={uptime}
      size="row"
      start={props.start ?? 0}
      end={props.end}
      {...(props.marks && { marks: props.marks })}
    >
      {cells.map(({ key, style }) => (
        <span key={key} className={styles.cell} style={style} aria-hidden="true" />
      ))}
    </PlotFrame>
  );
};
