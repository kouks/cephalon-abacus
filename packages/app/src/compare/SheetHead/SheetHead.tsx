import { Button } from '@/ui/Button/Button';
import { hidden } from '@/ui/Control.css';
import { Switch } from '@/ui/Switch/Switch';

import { BuildsMenu, type BuildsMenuProps } from '../BuildsMenu/BuildsMenu';
import * as styles from '../CompareSheet/CompareSheet.css';
import type { useCompareSheet } from '../CompareSheet/CompareSheet.hooks';

type View = ReturnType<typeof useCompareSheet>;

export type SheetHeadProps = {
  readonly heads: View['heads'];
  readonly menu: BuildsMenuProps;
  readonly differing: View['differing'];
};

const Head = ({ head }: { readonly head: View['heads'][number] }) => (
  <th scope="col" className={styles.head} style={head.style}>
    <div className={styles.headParts}>
      <Button variant="ghost" size="xs" onPress={head.onOpen}>
        <span className={hidden}>{`Open ${head.name}`}</span>
        <span aria-hidden>{`${head.letter} · ${head.weapon}`}</span>
      </Button>
      {head.label !== undefined && <span className={styles.secondary}>{head.label}</span>}
      {head.problem !== undefined && (
        <span className={styles.problem}>
          {head.problem.title}
          <span className={styles.note}>{head.problem.detail}</span>
        </span>
      )}
      <label className={styles.radio}>
        <input
          type="radio"
          className={styles.radioInput}
          name={head.radio.name}
          checked={head.radio.isChecked}
          onChange={head.radio.onChange}
        />
        Baseline<span className={hidden}>{`: ${head.name}`}</span>
      </label>
    </div>
  </th>
);

/** The sheet's head row: the Builds menu and "Only what differs", then a head for each build. */
export const SheetHead = ({ heads, menu, differing }: SheetHeadProps) => (
  <thead>
    <tr>
      <td className={styles.corner}>
        <div className={styles.cornerParts}>
          <BuildsMenu {...menu} />
          <Switch label="Only what differs" {...differing} />
        </div>
      </td>
      {heads.map((head) => (
        <Head key={head.id} head={head} />
      ))}
    </tr>
  </thead>
);
