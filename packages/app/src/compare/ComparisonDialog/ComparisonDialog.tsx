import { Button } from '@/ui/Button/Button';
import { Checkbox } from '@/ui/Checkbox/Checkbox';
import { Dialog } from '@/ui/Dialog/Dialog';
import { defined } from '@/ui/props';
import { TextField } from '@/ui/TextField/TextField';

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
  /** Whether it names the comparison: a new one is, from its builds (ABA-488). */
  readonly hasName?: boolean;
  /** The builds ticked as it opens. */
  readonly ticked: readonly string[];
  readonly isOpen: boolean;
  readonly onOpenChange: (isOpen: boolean) => void;
  /** The builds picked, two to six, and the name, empty where it takes none or was cleared. */
  readonly onConfirm: (ids: readonly string[], name: string) => void;
};

/** Which builds a comparison compares (ABA-486): two at least and six at most, ticked. */
export const ComparisonDialog = (props: ComparisonDialogProps) => {
  const dialog = useComparisonDialog(props);
  return (
    <Dialog
      title={props.title}
      isOpen={props.isOpen}
      onOpenChange={props.onOpenChange}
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
      {dialog.name !== undefined && <TextField label="Name" {...dialog.name} />}
      {dialog.boxes.map((box) => (
        <Checkbox key={box.id} {...box} />
      ))}
    </Dialog>
  );
};
