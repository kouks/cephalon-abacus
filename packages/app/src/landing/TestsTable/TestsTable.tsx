import { Icon } from '@/ui/Icon/Icon';
import { DamageText } from '@/damage/DamageText/DamageText';

import { numeric, ruled } from '../Table.css';
import * as styles from './TestsTable.css';
import { useTestsTable } from './TestsTable.hooks';

export type TestsTableProps = {
  /** How many in-game tests there are, every one of which matches, or the change wouldn't ship. */
  readonly count: number;
  readonly tests: readonly {
    readonly id: string;
    readonly question: string;
    /** "Yellow hit". */
    readonly reading: string;
    readonly inGame: number;
    readonly abacus: number;
  }[];
};

const COLUMNS = [
  { name: 'Test', className: undefined },
  { name: 'What it settles', className: undefined },
  { name: 'Reading', className: undefined },
  { name: 'In game', className: numeric },
  { name: 'Abacus', className: numeric },
];

/** The table's title, and that every test matches. */
const Head = ({ summary }: { readonly summary: string }) => (
  <div className={styles.head}>
    <span className={styles.title}>In-game tests</span>
    <span className={styles.summary}>
      <span className={styles.check}>
        <Icon name="check" />
      </span>
      {summary}
    </span>
  </div>
);

/** A few in-game tests: what each settles, and what the game showed beside what the engine gives. */
export const TestsTable = (props: TestsTableProps) => {
  const { summary, rows } = useTestsTable(props);
  return (
    <div className={styles.tests}>
      <Head summary={summary} />
      <div className={styles.scroll} role="region" aria-label="In-game tests" tabIndex={0}>
        <table className={`${ruled} ${styles.table}`} aria-label="In-game tests">
          <thead>
            <tr>
              {COLUMNS.map(({ name, className }) => (
                <th key={name} scope="col" className={className}>
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ id, question, reading, inGame, abacus }) => (
              <tr key={id}>
                <th scope="row" className={styles.nowrap}>
                  {id}
                </th>
                <td>
                  <DamageText>{question}</DamageText>
                </td>
                <td className={styles.nowrap}>
                  <DamageText>{reading}</DamageText>
                </td>
                <td className={numeric}>{inGame}</td>
                <td className={numeric}>{abacus}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
