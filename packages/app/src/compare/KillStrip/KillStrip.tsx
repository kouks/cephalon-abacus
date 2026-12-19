import type { FightBuild } from '../fightRows';
import { letter, marker, timeLine } from '../Plot.css';
import * as styles from './KillStrip.css';
import { useKillStrip } from './KillStrip.hooks';

export type KillStripProps = {
  readonly builds: readonly FightBuild[];
  /** The fight's length: where the time axis ends. */
  readonly end: number;
  /** The builds fight a battle group, whose health is all its enemies' and which is cleared (ABA-577). */
  readonly isGroup?: boolean;
};

/**
 * Each build's time to kill, or to clear a battle group, in a lane: in Monte Carlo a rod over the
 * middle 80% of its runs and a bead at the median, in expected value a bead alone, and None killed
 * where it never did.
 */
export const KillStrip = (props: KillStripProps) => {
  const strip = useKillStrip(props);
  return (
    <div role="img" aria-label={strip.label} className={styles.strip} style={strip.style}>
      {strip.times.map(({ t, left }) => (
        <span key={t} className={timeLine} style={{ left }} aria-hidden />
      ))}
      {strip.marks.map((mark) => (
        <span key={mark.id} className={styles.lane} style={mark.style} aria-hidden>
          <span className={`${letter} ${styles.laneLetter}`} style={mark.place}>
            {mark.letter}
          </span>
          {mark.rod && <span className={styles.rod} style={mark.rod} />}
          {mark.bead && <span className={`${marker} ${styles.bead}`} style={mark.bead} />}
          {!mark.rod && !mark.bead && <span className={styles.none}>{strip.none}</span>}
        </span>
      ))}
    </div>
  );
};
