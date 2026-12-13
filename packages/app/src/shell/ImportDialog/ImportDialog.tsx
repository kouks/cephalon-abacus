import type { Library } from '@abacus/data/load/library';

import type { ReadWord } from '@/ocr/words';
import { Button } from '@/ui/Button/Button';
import { Dialog } from '@/ui/Dialog/Dialog';
import * as control from '@/ui/Control.css';
import { ImageDrop } from '@/ui/ImageDrop/ImageDrop';

import type { Build } from '../builds';
import type { ReviewRow } from '../screenshotBuild';
import * as styles from './ImportDialog.css';
import { useImportDialog } from './ImportDialog.hooks';

export type ImportDialogProps = {
  readonly library: Library;
  readonly build: Build;
  readonly isOpen: boolean;
  readonly onOpenChange: (isOpen: boolean) => void;
  /** The build as read, once the player has checked it. */
  readonly onReplace: (build: Build) => void;
  /** The words in a screenshot, and where (`ocr/readText`). */
  readonly readWords: (image: Blob) => Promise<readonly ReadWord[]>;
};

type ReviewProps = { readonly rows: readonly ReviewRow[]; readonly leftOut: string | undefined };

const Review = ({ rows, leftOut }: ReviewProps) => (
  <>
    <table className={styles.table}>
      <thead>
        <tr>
          <th scope="col">
            <span className={control.hidden}>Slot</span>
          </th>
          <th scope="col">Now</th>
          <th scope="col">Read</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.label} className={row.now === row.read ? styles.same : undefined}>
            <th scope="row">{row.label}</th>
            <td>{row.now}</td>
            <td>{row.isUnsure ? `${row.read} ?` : row.read}</td>
          </tr>
        ))}
      </tbody>
    </table>
    <p className={styles.note}>
      ? marks a name not read letter for letter: the closest the library has. Ranks aren’t read, so
      each mod goes in at its max rank. Check both after.
    </p>
    {leftOut !== undefined && <p className={styles.note}>{leftOut}</p>}
  </>
);

/**
 * A build read off a screenshot of the arsenal (ABA-109), in two steps: the screenshot, dropped,
 * chosen or pasted; then what it changes, slot by slot, to check before it replaces the build.
 */
export const ImportDialog = (props: ImportDialogProps) => {
  const dialog = useImportDialog(props);
  const actions = dialog.rows !== undefined && (
    <>
      <Button onPress={dialog.handleCancel}>Cancel</Button>
      <Button variant="primary" onPress={dialog.handleReplace}>
        Replace build
      </Button>
    </>
  );
  return (
    <Dialog
      title="Import a build"
      detail="From a screenshot of the arsenal"
      isOpen={props.isOpen}
      onOpenChange={dialog.handleOpenChange}
      {...(actions === false ? {} : { actions })}
    >
      {dialog.rows === undefined ? (
        <ImageDrop
          title="Drop a screenshot of the weapon’s mods"
          onImage={dialog.handleImage}
          isReading={dialog.isReading}
          {...(dialog.error === undefined ? {} : { error: dialog.error })}
        />
      ) : (
        <Review rows={dialog.rows} leftOut={dialog.leftOut} />
      )}
    </Dialog>
  );
};
