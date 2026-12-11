import { subhead } from '@/ui/Band.css';
import { Button } from '@/ui/Button/Button';
import { Checkbox } from '@/ui/Checkbox/Checkbox';
import { Dialog } from '@/ui/Dialog/Dialog';
import { TextField } from '@/ui/TextField/TextField';

import * as styles from './GraphDialog.css';
import { useGraphDialog } from './GraphDialog.hooks';

export type GraphDialogProps = {
  readonly isOpen: boolean;
  readonly onOpenChange: (isOpen: boolean) => void;
  readonly title: string;
  readonly onTitle: (title: string) => void;
  /** Every series, each picked marked, and why the run can't draw one where it can't. */
  readonly series: readonly {
    readonly id: string;
    readonly label: string;
    readonly isSelected: boolean;
    readonly disabledReason?: string;
  }[];
  readonly onToggle: (id: string, isSelected: boolean) => void;
  /** Why it can't be added yet, where it can't: no title, no series. */
  readonly addReason?: string;
  readonly onAdd: () => void;
};

/** A graph the player puts together: its title, and the series it draws. */
export const GraphDialog = (props: GraphDialogProps) => {
  const { seriesId } = useGraphDialog();
  return (
    <Dialog
      title="Custom graph"
      isOpen={props.isOpen}
      onOpenChange={props.onOpenChange}
      actions={
        <Button
          {...(props.addReason === undefined
            ? { onPress: props.onAdd }
            : { disabledReason: props.addReason })}
        >
          Add graph
        </Button>
      }
    >
      <div className={styles.body}>
        <TextField label="Title" value={props.title} onChange={props.onTitle} />
        <div role="group" aria-labelledby={seriesId} className={styles.series}>
          <span id={seriesId} className={subhead}>
            Series
          </span>
          <p className={styles.note}>
            Direct damage splits by crit tier or by damage type, one or the other.
          </p>
          {props.series.map(({ id, label, isSelected }) => (
            <Checkbox
              key={id}
              label={label}
              isSelected={isSelected}
              onChange={(selected) => props.onToggle(id, selected)}
            />
          ))}
        </div>
      </div>
    </Dialog>
  );
};
