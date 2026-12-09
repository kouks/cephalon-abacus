import type { HitTrace } from '@abacus/engine';

import type { NameOf } from '@/format/warnings';
import { GraphTable } from '@/graphs/GraphTable/GraphTable';

import { FactorList } from '../FactorList/FactorList';
import * as styles from './ShotBreakdown.css';
import { useShotBreakdown } from './ShotBreakdown.hooks';

export type ShotBreakdownProps = {
  /** "Shot 5". */
  readonly title: string;
  /** Its pellets' traces. */
  readonly pellets: readonly HitTrace[];
  /** The extra hits it made. */
  readonly extras?: readonly HitTrace[];
  readonly nameOf: NameOf;
  /** The result's warnings, as sentences. */
  readonly warnings?: readonly string[];
};

/**
 * Every number of one shot the trace explains: its total, the enemy and the buffs as it fired, its
 * pellets, damage types, factors, procs, DoTs and extra hits, and the warnings.
 */
export const ShotBreakdown = (props: ShotBreakdownProps) => {
  const { headingId, total, state, buffs, before, factors, after, warnings } =
    useShotBreakdown(props);
  return (
    <section className={styles.breakdown} aria-labelledby={headingId}>
      <header className={styles.header}>
        <h3 id={headingId} className={styles.title}>
          {props.title}
        </h3>
        <p className={styles.total}>{total}</p>
        <p className={styles.state}>{state}</p>
        {buffs.length > 0 && (
          <ul className={styles.chips} aria-label="Buffs as it fired">
            {buffs.map((buff) => (
              <li key={buff} className={styles.chip}>
                {buff}
              </li>
            ))}
          </ul>
        )}
      </header>
      {before.map((table) => (
        <GraphTable key={table.caption} {...table} isFolded={false} />
      ))}
      {factors !== undefined && <FactorList {...factors} nameOf={props.nameOf} />}
      {after.map((table) => (
        <GraphTable key={table.caption} {...table} isFolded={false} />
      ))}
      {warnings.length > 0 && (
        <ul className={styles.warnings} aria-label="Warnings">
          {warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      )}
    </section>
  );
};
