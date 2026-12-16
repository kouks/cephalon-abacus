import { Button as AriaButton } from 'react-aria-components';

import { Button } from '@/ui/Button/Button';
import { Popover, type PopoverProps } from '@/ui/Popover/Popover';

import * as styles from './Archive.css';
import { useArchive } from './Archive.hooks';

/** A build or comparison archived, by name: "Felarx · Heat", a comparison's "Crit". */
type Archived = { readonly id: string; readonly name: string };

export type ArchiveProps = {
  readonly builds: readonly Archived[];
  readonly comparisons: readonly Archived[];
  /** Restored and on screen: it closes. */
  readonly onOpen: (id: string) => void;
  /** Back among the tabs, the last of its kind, not on screen: it stays open. */
  readonly onRestore: (id: string) => void;
  /** Deleted, once its tab's question is answered (ABA-501). */
  readonly onDelete: (id: string) => void;
  /** Where focus goes as it closes, its button gone with the last one archived. */
  readonly restoreFocus: NonNullable<PopoverProps['restoreFocus']>;
};

type Row = ReturnType<typeof useArchive>['sections'][number]['rows'][number];

/** Its name, which opens it, then a button that restores it and one that deletes it. */
const ArchivedRow = ({ row }: { readonly row: Row }) => (
  <li className={styles.row}>
    <AriaButton className={styles.name} data-name onPress={row.handleOpen}>
      <span className={styles.text}>{row.name}</span>
    </AriaButton>
    <Button
      variant="ghost"
      size="sm"
      icon="restore"
      label={`Restore ${row.name}`}
      onPress={row.handleRestore}
    />
    <Button
      variant="bin"
      size="sm"
      icon="bin"
      label={`Delete ${row.name}`}
      onPress={row.handleDelete}
    />
  </li>
);

/**
 * What is archived (ABA-490), behind a button at the nav's end while anything is: the builds, then
 * the comparisons, each under its heading where there are some (ABA-501). A name opens it; the
 * buttons beside it restore it or delete it, which asks first. A long archive scrolls.
 */
export const Archive = (props: ArchiveProps) => {
  const archive = useArchive(props);
  return (
    <Popover
      label="Archive"
      variant="list"
      isOpen={archive.isOpen}
      onOpenChange={archive.setOpen}
      restoreFocus={props.restoreFocus}
      trigger={
        <Button variant="ghost" icon="archive">
          Archive
        </Button>
      }
    >
      <div ref={archive.ref}>
        {archive.sections.map(({ id, title, rows }) => (
          <section key={id} aria-labelledby={id}>
            <h2 id={id} className={styles.heading}>
              {title}
            </h2>
            <ul className={styles.list}>
              {rows.map((row) => (
                <ArchivedRow key={row.id} row={row} />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Popover>
  );
};
