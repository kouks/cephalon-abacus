import { DamageText } from '@/damage/DamageText/DamageText';
import { Button } from '@/ui/Button/Button';

import * as styles from '../CompareSheet/CompareSheet.css';
import type { useCompareSheet } from '../CompareSheet/CompareSheet.hooks';

type View = ReturnType<typeof useCompareSheet>;

export type SheetGroupProps = { readonly group: View['groups'][number]; readonly view: View };

type RowProps = { readonly row: View['groups'][number]['rows'][number]; readonly view: View };

/** A row: its name, with a source's swatch, then each build's cell, with a share's bar. */
const Row = ({ row, view }: RowProps) => (
  <tr>
    <th scope="row" className={row.isPart ? `${styles.name} ${styles.part}` : styles.name}>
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
      <td key={view.heads[index]?.id ?? index} className={styles.value}>
        <DamageText>{cell.text}</DamageText>
        {cell.share !== undefined && row.swatch !== undefined && (
          <span className={styles.track} aria-hidden>
            <span
              className={`${styles.bar} ${row.swatch.isHatched ? styles.hatched : ''}`}
              style={{
                ...view.paintOf(row.swatch.color),
                width: `${String(cell.share * 100)}%`,
              }}
            />
          </span>
        )}
      </td>
    ))}
  </tr>
);

/** A group of the sheet: its heading row, which folds it, and its rows, a cell for each build. */
export const SheetGroup = ({ group, view }: SheetGroupProps) => (
  <tbody>
    <tr>
      <th scope="rowgroup" colSpan={view.heads.length + 1} className={styles.groupHead}>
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
          {group.note !== '' && <span className={styles.secondary}>{group.note}</span>}
        </div>
      </th>
    </tr>
    {group.isOpen && group.rows.map((row) => <Row key={row.id} row={row} view={view} />)}
  </tbody>
);
