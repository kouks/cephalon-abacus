import { Button } from '@/ui/Button/Button';
import { Checkbox } from '@/ui/Checkbox/Checkbox';
import * as control from '@/ui/Control.css';
import { Dialog } from '@/ui/Dialog/Dialog';
import { defined } from '@/ui/props';
import { TextField } from '@/ui/TextField/TextField';

import * as styles from './ComparisonDialog.css';
import { useComparisonDialog } from './ComparisonDialog.hooks';

export type ComparisonDialogProps = {
  /** "Add comparison", or "Change builds" for one there is. */
  readonly title: string;
  /** What its button says: "Compare", or "Save". */
  readonly confirmLabel: string;
  /** Every build, by its tab's label ("B · Braton · Viral") and its name ("Braton · Viral"). */
  readonly builds: readonly {
    readonly id: string;
    readonly label: string;
    readonly name: string;
  }[];
  /**
   * A new comparison's place among the comparisons, from 0: a new one is named, after its builds
   * (ABA-488), and the header reads as its tab will. Rename names one there is.
   */
  readonly place?: number;
  /** The builds ticked as it opens. */
  readonly ticked: readonly string[];
  readonly isOpen: boolean;
  readonly onOpenChange: (isOpen: boolean) => void;
  /** The builds picked, two to six, and the name, empty where it takes none or was cleared. */
  readonly onConfirm: (ids: readonly string[], name: string) => void;
};

/**
 * Which builds a comparison compares (ABA-486), two at least, ticked in two columns: with six
 * ticked, the rest wait. Its name after them.
 */
export const ComparisonDialog = (props: ComparisonDialogProps) => {
  const dialog = useComparisonDialog(props);
  return (
    <Dialog
      title={props.title}
      isOpen={props.isOpen}
      onOpenChange={props.onOpenChange}
      {...defined({ detail: dialog.detail })}
      actions={
        <Button
          variant="primary"
          onPress={dialog.handleConfirm}
          {...defined({ disabledReason: dialog.disabledReason })}
        >
          {props.confirmLabel}
        </Button>
      }
    >
      <div className={styles.fields}>
        <div role="group" aria-labelledby={dialog.groupId} className={styles.group}>
          <span id={dialog.groupId} className={control.label}>
            Builds
          </span>
          <div className={styles.boxes}>
            {dialog.boxes.map((box) => (
              <Checkbox key={box.id} areNotesHidden {...box} />
            ))}
          </div>
          {dialog.isFull && <span className={control.description}>{dialog.fullReason}</span>}
        </div>
        {dialog.name !== undefined && <TextField label="Name" {...dialog.name} />}
      </div>
    </Dialog>
  );
};
