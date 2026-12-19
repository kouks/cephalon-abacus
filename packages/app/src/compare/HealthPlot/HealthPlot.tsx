import { LineSeries } from '@/graphs/LineSeries/LineSeries';

import type { FightBuild } from '../fightRows';
import { letter, marker, timeLine } from '../Plot.css';
import * as styles from './HealthPlot.css';
import { useHealthPlot } from './HealthPlot.hooks';

export type HealthPlotProps = {
  readonly builds: readonly FightBuild[];
  /** The fight's length: where the time axis ends. */
  readonly end: number;
  /** Each line is a build's median run, not its one fight. */
  readonly isMonteCarlo: boolean;
  /** The builds fight a battle group, whose health is all its enemies' and which is cleared (ABA-577). */
  readonly isGroup?: boolean;
  /** Its lines are of older fights, while the engine fights the new ones. */
  readonly isUpdating?: boolean;
};

/** The enemy's health over each build's run: a stepped line each, a dot where it ends, and its letter. */
export const HealthPlot = (props: HealthPlotProps) => {
  const plot = useHealthPlot(props);
  return (
    <div
      role="img"
      aria-label={plot.label}
      className={props.isUpdating === true ? `${styles.plot} ${styles.stale}` : styles.plot}
    >
      {plot.times.map(({ t, left }) => (
        <span key={t} className={timeLine} style={{ left }} aria-hidden />
      ))}
      {plot.ticks.map(({ label, style }) => (
        <span key={label} aria-hidden>
          <span className={styles.rule} style={style} />
          <span className={styles.healthTick} style={style}>
            {label}
          </span>
        </span>
      ))}
      {plot.lines.map((line) => (
        <span key={line.id} aria-hidden>
          <LineSeries {...line.series} />
          <span className={`${marker} ${styles.dot}`} style={line.style} />
        </span>
      ))}
      {plot.labels.map((label) => (
        <span
          key={label.id}
          className={`${letter} ${label.isLeft ? styles.letterLeft : styles.letterRight}`}
          style={label.style}
          aria-hidden
        >
          {label.text}
        </span>
      ))}
    </div>
  );
};
