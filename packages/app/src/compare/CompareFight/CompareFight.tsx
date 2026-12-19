import { warningTag } from '@/ui/Tag.css';

import type { FightBuild } from '../fightRows';
import { HealthPlot } from '../HealthPlot/HealthPlot';
import { KillStrip } from '../KillStrip/KillStrip';
import { tick } from '../Plot.css';
import * as styles from './CompareFight.css';
import { useCompareFight } from './CompareFight.hooks';

export type CompareFightProps = {
  readonly builds: readonly FightBuild[];
  /** The fight's length: where the time axis ends. */
  readonly end: number;
  /** The builds fight a battle group, whose health is all its enemies' and which is cleared (ABA-577). */
  readonly isGroup?: boolean;
  /** The fights are of older scenarios, while the engine fights these. */
  readonly isStale?: boolean;
  /** The fights are of older builds, and none is coming until Run (Monte Carlo, ABA-300). */
  readonly isOutOfDate?: boolean;
};

type View = ReturnType<typeof useCompareFight>;

/** The health graph's rail: its title, what it shows, Out of date, and which line is whose. */
const HealthRail = ({ view }: { readonly view: View }) => (
  <td className={styles.rail}>
    <h3 className={styles.title}>{view.words.health}</h3>
    {view.isMonteCarlo && <span className={styles.subtitle}>Each build’s median run</span>}
    {view.isOutOfDate && <span className={`${warningTag} ${styles.narrowOnly}`}>Out of date</span>}
    <ul className={styles.legend}>
      {view.legend.map(({ id, name, paint }) => (
        <li key={id} className={styles.key}>
          <span className={styles.swatch} style={paint} />
          {name}
        </li>
      ))}
    </ul>
  </td>
);

/** The sheet's fight: the enemy's or the battle group's health, each build's time to kill it, and their one time axis. */
export const CompareFight = (props: CompareFightProps) => {
  const view = useCompareFight(props);
  return (
    <tbody aria-busy={view.isUpdating}>
      <tr>
        <HealthRail view={view} />
        <td colSpan={view.span} className={styles.plotCell}>
          <HealthPlot {...props} isMonteCarlo={view.isMonteCarlo} isUpdating={view.isUpdating} />
        </td>
      </tr>
      <tr>
        <td className={styles.rail}>
          <h3 className={styles.title}>{view.words.time}</h3>
          {view.isMonteCarlo && (
            <span className={styles.subtitle}>
              The middle 80% of each build’s runs, and the median
            </span>
          )}
        </td>
        <td colSpan={view.span} className={styles.plotCell}>
          <KillStrip {...props} />
        </td>
      </tr>
      <tr aria-hidden>
        <td className={styles.rail} />
        <td colSpan={view.span} className={styles.axisCell}>
          <div className={styles.axis}>
            {view.axis.map(({ label, style }) => (
              <span key={label} className={`${tick} ${styles.timeTick}`} style={style}>
                {label}
              </span>
            ))}
          </div>
        </td>
      </tr>
    </tbody>
  );
};
