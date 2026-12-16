import { Button } from '@/ui/Button/Button';
import { Popover } from '@/ui/Popover/Popover';

import * as styles from './Archive.css';
import { useArchive } from './Archive.hooks';

export type ArchiveProps = {
  /** The builds and comparisons archived, by name: "Felarx · Heat", "Compare · Crit". */
  readonly items: readonly { readonly id: string; readonly name: string }[];
  /** On screen, its tab shown, marked archived. */
  readonly onOpen: (id: string) => void;
  /** Back among the tabs, the last shown of its kind. */
  readonly onRestore: (id: string) => void;
};

/**
 * What is archived (ABA-490), behind a button at the nav's end while anything is: each name opens
 * it, and the button beside it restores it.
 */
export const Archive = (props: ArchiveProps) => {
  const archive = useArchive(props);
  return (
    <Popover
      label="Archive"
      isOpen={archive.isOpen}
      onOpenChange={archive.setOpen}
      trigger={
        <Button variant="ghost" icon="archive">
          Archive
        </Button>
      }
    >
      <ul className={styles.list}>
        {archive.rows.map((row) => (
          <li key={row.id} className={styles.row}>
            <Button variant="ghost" onPress={row.handleOpen}>
              {row.name}
            </Button>
            <Button
              variant="ghost"
              icon="reset"
              label={`Restore ${row.name}`}
              onPress={row.handleRestore}
            />
          </li>
        ))}
      </ul>
    </Popover>
  );
};
