import { DamageText } from '@/damage/DamageText/DamageText';
import { Button } from '@/ui/Button/Button';
import { pending } from '@/ui/Pending.css';

import type { useCompareSheet } from '../CompareSheet/CompareSheet.hooks';
import * as styles from './SheetGroup.css';

type View = ReturnType<typeof useCompareSheet>;

export type SheetGroupProps = { readonly group: View['groups'][number]; readonly view: View };

type SheetRow = View['groups'][number]['rows'][number];

type RowProps = { readonly row: SheetRow; readonly view: View };

type ShareProps = {
  readonly cell: SheetRow['cells'][number];
  readonly swatch: NonNullable<SheetRow['swatch']>;
  readonly view: View;
};

/** A source's share of the damage: its number, and a bar of its colour beside it. */
const Share = ({ cell, swatch, view }: ShareProps) => (
  <div className={styles.share}>
    <span className={styles.shareText}>
      <DamageText>{cell.text}</DamageText>
    </span>
    <span className={styles.track} aria-hidden>
      <span
        className={`${styles.bar} ${swatch.isHatched ? styles.hatched : ''}`}
        style={{ ...view.paintOf(swatch.color), width: `${String((cell.share ?? 0) * 100)}%` }}
      />
    </span>
  </div>
);

/** A row: its name, with a source's swatch, then each build's cell, with a share's bar. */
const Row = ({ row, view }: RowProps) => (
  <tr>
    <th
      scope="row"
      className={row.isPart ? `${styles.name} ${styles.part} ${styles.partName}` : styles.name}
    >
      {row.swatch !== undefined && (
        <span
          className={`${styles.swatch} ${row.swatch.isHatched ? styles.hatched : ''}`}
          style={view.paintOf(row.swatch.color)}
          aria-hidden
        />
      )}
      <DamageText>{row.label}</DamageText>
    </th>
    {row.cells.map((cell, index) => (
      <td
        key={view.heads[index]?.id ?? index}
        className={`${styles.value} ${row.isPart ? styles.part : ''} ${cell.isPending ? pending : ''}`}
      >
        {cell.share !== undefined && row.swatch !== undefined ? (
          <Share cell={cell} swatch={row.swatch} view={view} />
        ) : (
          <DamageText>{cell.text}</DamageText>
        )}
      </td>
    ))}
  </tr>
);

/** A group of the sheet: its heading row, which folds it, and its rows, a cell for each build. */
export const SheetGroup = ({ group, view }: SheetGroupProps) => (
  <tbody>
    <tr>
      <td colSpan={view.heads.length + 1} className={styles.groupHead}>
        <div className={styles.groupParts}>
          <h3 className={styles.groupTitle}>
            <Button
              variant="ghost"
              size="xs"
              icon={group.isOpen ? 'chevronDown' : 'chevronRight'}
              isExpanded={group.isOpen}
              onPress={group.onFold}
            >
              <span className={styles.caps}>{group.title}</span>
            </Button>
          </h3>
          {group.note !== '' && <span className={styles.groupNote}>{group.note}</span>}
        </div>
      </td>
    </tr>
    {group.isOpen && group.rows.map((row) => <Row key={row.id} row={row} view={view} />)}
  </tbody>
);
