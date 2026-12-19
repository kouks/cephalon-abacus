import { DamageText } from '@/damage/DamageText/DamageText';
import { FoeName, type FoeNameProps } from '@/target/FoeName/FoeName';
import { Button } from '@/ui/Button/Button';

import { useDealtTable } from './DealtTable.hooks';
import { ShortNumber } from '../ShortNumber/ShortNumber';
import * as styles from './DealtTable.css';

/** A column after the amount's. */
type Column = 'hits' | 'average' | 'most' | 'crit' | 'uptime' | 'enemies' | 'dps';

type Cells = Readonly<Record<'share' | 'amount' | Column, string>>;

type Row = {
  readonly id: string;
  readonly label: string;
  /** Its bar's colour, and its swatch's where its name has no mark. */
  readonly color: string;
  readonly hasSwatch: boolean;
  /** The enemy of a group it is, marked by its role. */
  readonly foe?: Omit<FoeNameProps, 'name'>;
  /** Its share of the whole, for its bar. */
  readonly fraction: number;
  readonly cells: Cells;
  readonly children?: readonly Row[];
};

export type DealtTableProps = {
  /** What the table is, for screen readers: "What it dealt, by source". */
  readonly label: string;
  /** The rows' header: "Source", "Crit tier", "Damage type". */
  readonly first: string;
  /** The columns after the amount: all but a group's enemies unless it says. */
  readonly columns?: readonly Column[];
  readonly rows: readonly Row[];
  readonly total: Pick<Cells, 'share' | 'amount' | 'dps'>;
  /** The rows open from the start: Direct hits, to their damage types. */
  readonly defaultExpanded?: readonly string[];
};

const Amount = ({
  share,
  amount,
  fraction,
  color,
}: Pick<Cells, 'share' | 'amount'> & { readonly fraction: number; readonly color: string }) => (
  <div className={styles.amount}>
    <span className={styles.share}>{share}</span>
    <span className={styles.track} aria-hidden>
      <span style={{ width: `${String(fraction * 100)}%`, background: color }} />
    </span>
    <span className={styles.figure}>
      <ShortNumber>{amount}</ShortNumber>
    </span>
  </div>
);

type Table = ReturnType<typeof useDealtTable>;
type Line = Table['lines'][number];

const Name = ({ row, isExpanded, handleToggle }: Line) => {
  const name = row.foe ? (
    <FoeName {...row.foe} name={row.label} />
  ) : (
    <span>
      <DamageText>{row.label}</DamageText>
    </span>
  );
  if (handleToggle === undefined) {
    return (
      <>
        {row.hasSwatch && (
          <span className={styles.swatch} style={{ background: row.color }} aria-hidden />
        )}
        {name}
      </>
    );
  }
  return (
    <Button
      variant="ghost"
      icon={isExpanded ? 'chevronDown' : 'chevronRight'}
      isExpanded={isExpanded}
      onPress={handleToggle}
    >
      {name}
    </Button>
  );
};

const Body = ({ line, keys }: { readonly line: Line; readonly keys: Table['keys'] }) => (
  <tr data-depth={line.depth}>
    <th scope="row" className={styles.name}>
      <span className={styles.label}>
        <Name {...line} />
      </span>
    </th>
    <td className={styles.cell}>
      <Amount {...line.row.cells} fraction={line.row.fraction} color={line.row.color} />
    </td>
    {keys.map((key) => (
      <td key={key} className={styles.value}>
        <ShortNumber>{line.row.cells[key]}</ShortNumber>
      </td>
    ))}
  </tr>
);

/** What a stretch of a fight dealt, a row each of what dealt it, some opening to their parts, and the total. */
export const DealtTable = (props: DealtTableProps) => {
  const table = useDealtTable(props);
  return (
    // A phone scrolls its columns sideways in their own box, which is a stop by keyboard for it.
    <div className={styles.scroll} role="region" aria-label={props.label} tabIndex={0}>
      <table className={styles.table} aria-label={props.label}>
        <thead>
          <tr>
            {[props.first, ...table.columns].map((column) => (
              <th key={column} scope="col" className={styles.head}>
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.lines.map((line) => (
            <Body key={line.row.id} line={line} keys={table.keys} />
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" className={`${styles.name} ${styles.total}`}>
              Total
            </th>
            <td className={`${styles.cell} ${styles.total}`}>
              <Amount {...props.total} fraction={1} color={table.totalColor} />
            </td>
            {table.keys.map((key) => (
              <td key={key} className={`${styles.value} ${styles.total}`}>
                <ShortNumber>{key === 'dps' ? props.total.dps : ''}</ShortNumber>
              </td>
            ))}
          </tr>
        </tfoot>
      </table>
    </div>
  );
};
