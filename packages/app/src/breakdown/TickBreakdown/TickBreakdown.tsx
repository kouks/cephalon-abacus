import type { TickTrace } from '@abacus/engine';

import type { NameOf } from '@/format/warnings';
import { GraphTable } from '@/graphs/GraphTable/GraphTable';
import { DamageText } from '@/damage/DamageText/DamageText';

import { FactorList } from '../FactorList/FactorList';
import * as styles from './TickBreakdown.css';
import { useTickBreakdown } from './TickBreakdown.hooks';

export type TickBreakdownProps = {
  /** "Bleed pulse". */
  readonly title: string;
  readonly tick: TickTrace;
  readonly nameOf: NameOf;
};

/** Every number of one tick or pulse: its total, the stacks it is of and their seeds, its factors. */
export const TickBreakdown = (props: TickBreakdownProps) => {
  const { headingId, total, state, stacks } = useTickBreakdown(props);
  return (
    <section className={styles.breakdown} aria-labelledby={headingId}>
      <header className={styles.header}>
        <h3 id={headingId} className={styles.title}>
          <DamageText>{props.title}</DamageText>
        </h3>
        <p className={styles.total}>{total}</p>
        <p className={styles.state}>{state}</p>
      </header>
      <GraphTable {...stacks} isFolded={false} />
      <FactorList caption="Factors" factors={props.tick.factors} nameOf={props.nameOf} />
    </section>
  );
};
