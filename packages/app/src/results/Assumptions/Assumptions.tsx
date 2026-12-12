import { Link } from 'react-aria-components';

import { DamageText } from '@/damage/DamageText/DamageText';
import { ALL_ASSUMED, type AssumedRow } from '@/engine/assumptions';
import { Disclosure } from '@/ui/Disclosure/Disclosure';

import * as styles from './Assumptions.css';

export type AssumptionsProps = {
  /** The assumptions the build and its fight read, open ones first. */
  readonly assumed: readonly AssumedRow[];
};

const Test = ({ row }: { row: AssumedRow }) => (
  <span className={styles.state}>
    {row.isOpen ? 'Open until ' : 'Confirmed by '}
    {row.href === undefined ? (
      row.test
    ) : (
      <Link className={styles.link} href={row.href}>
        {row.test}
      </Link>
    )}
  </span>
);

const List = ({ rows }: { rows: readonly AssumedRow[] }) => (
  <ul className={styles.list}>
    {rows.map((row) => (
      <li key={row.name} className={row.isOpen ? `${styles.item} ${styles.open}` : styles.item}>
        <span>
          <DamageText>{row.words}</DamageText>
          <Test row={row} />
        </span>
      </li>
    ))}
  </ul>
);

/**
 * What the numbers rest on where the wiki doesn't settle a rule, each with the in-game test that
 * does, and every such rule the engine has in a fold (ABA-287).
 */
export const Assumptions = ({ assumed }: AssumptionsProps) => (
  <section className={styles.assumptions}>
    <h3 className={styles.heading}>Assumed</h3>
    <p className={styles.lead}>
      {assumed.length > 0
        ? 'Rules the wiki leaves open that these numbers rest on, and the in-game test of each.'
        : 'These numbers rest on no rule the wiki leaves open.'}
    </p>
    {assumed.length > 0 && <List rows={assumed} />}
    <Disclosure title={`All ${String(ALL_ASSUMED.length)} assumptions`}>
      <List rows={ALL_ASSUMED} />
    </Disclosure>
  </section>
);
