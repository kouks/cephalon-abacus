import { DamageText } from '@/damage/DamageText/DamageText';
import { FoeName, type FoeNameProps } from '@/target/FoeName/FoeName';
import { Button } from '@/ui/Button/Button';

import { scroll, table } from '../DealtTable/DealtTable.css';
import { ShortNumber } from '../ShortNumber/ShortNumber';
import * as styles from './EventTable.css';
import { useEventTable } from './EventTable.hooks';

type Row = {
  readonly id: string;
  /** "9.71 s"; a part leaves it empty. */
  readonly time: string;
  readonly label: string;
  /** The enemy of a battle group it happened to (ABA-599). */
  readonly foe?: FoeNameProps;
  readonly what: string;
  /** A square a pellet, in its crit tier's colour. */
  readonly tiers?: readonly string[];
  /** "Bleed 1 → 2", each on a line of its own; none is a dash. */
  readonly stacks: readonly string[];
  readonly damage: string;
  readonly children?: readonly Row[];
};

export type EventTableProps = {
  /** What the table is, for screen readers. */
  readonly label: string;
  readonly rows: readonly Row[];
  /** Whether it has a column for each row's enemy: a battle group's does. */
  readonly hasFoes?: boolean;
  /** What the window's hits dealt, under the rows. */
  readonly total: { readonly label: string; readonly value: string };
};

type Line = ReturnType<typeof useEventTable>['lines'][number];

const Name = ({ row, isExpanded, handleToggle }: Line) =>
  handleToggle === undefined ? (
    // In a span of its own, as a flex box drops the space after a status's mark and name.
    <span>
      <DamageText>{row.label}</DamageText>
    </span>
  ) : (
    <Button
      variant="ghost"
      icon={isExpanded ? 'chevronDown' : 'chevronRight'}
      isExpanded={isExpanded}
      onPress={handleToggle}
    >
      <DamageText>{row.label}</DamageText>
    </Button>
  );

const Body = ({ line, hasFoes }: { readonly line: Line; readonly hasFoes: boolean }) => (
  <tr data-depth={line.depth}>
    <td className={styles.time}>{line.row.time}</td>
    <th scope="row" className={styles.name}>
      <span className={styles.label}>
        <Name {...line} />
      </span>
    </th>
    {hasFoes && (
      <td className={styles.cell}>{line.row.foe ? <FoeName {...line.row.foe} /> : '–'}</td>
    )}
    <td className={styles.cell}>
      <span className={styles.what}>
        {line.row.tiers && (
          <span className={styles.tiers} aria-hidden>
            {line.row.tiers.map((color, index) => (
              <span key={index} className={styles.tier} style={{ background: color }} />
            ))}
          </span>
        )}
        {line.row.what}
      </span>
    </td>
    <td className={styles.cell}>
      {line.row.stacks.length === 0
        ? '–'
        : line.row.stacks.map((each) => (
            <span key={each} className={styles.stack}>
              <DamageText>{each}</DamageText>
            </span>
          ))}
    </td>
    <td className={styles.value}>
      <ShortNumber>{line.row.damage}</ShortNumber>
    </td>
  </tr>
);

/** What the window's hits dealt, under the rows. */
const Foot = ({
  total,
  span,
}: {
  readonly total: EventTableProps['total'];
  readonly span: number;
}) => (
  <tfoot>
    <tr>
      <th scope="row" colSpan={span} className={styles.total}>
        {total.label}
      </th>
      <td className={styles.totalValue}>
        <ShortNumber>{total.value}</ShortNumber>
      </td>
    </tr>
  </tfoot>
);

/** A run's events in order, each with what it did, the stacks it changed and its damage, a shot opening to its pellets. */
export const EventTable = (props: EventTableProps) => {
  const { columns, lines } = useEventTable(props);
  return (
    // A phone scrolls its columns sideways in their own box, which is a stop by keyboard for it.
    <div className={scroll} role="region" aria-label={props.label} tabIndex={0}>
      <table className={table} aria-label={props.label} data-tutorial="events">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column} scope="col" className={styles.head}>
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {lines.length === 0 && (
            <tr>
              <td colSpan={columns.length} className={styles.empty}>
                Nothing of the kinds shown happened in the window.
              </td>
            </tr>
          )}
          {lines.map((line) => (
            <Body key={line.row.id} line={line} hasFoes={props.hasFoes === true} />
          ))}
        </tbody>
        <Foot total={props.total} span={columns.length - 1} />
      </table>
    </div>
  );
};
