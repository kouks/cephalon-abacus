import { DamageText } from '@/damage/DamageText/DamageText';
import { Icon } from '@/ui/Icon/Icon';
import { NumberField, type NumberFieldProps } from '@/ui/NumberField/NumberField';
import { Stepper } from '@/ui/Stepper/Stepper';
import { Switch } from '@/ui/Switch/Switch';

import type { PlayerNote } from '../playerStats';
import * as styles from './ConditionalRow.css';
import { useConditionalRow } from './ConditionalRow.hooks';

export type ConditionalRowProps = {
  /** Its module's, or its weapon's, name. */
  readonly name: string;
  /** What starts it, in words: "on kill". Where it has no switch, what it reads: "reads your armor". */
  readonly trigger: string;
  /** The stacks it starts the fight with, set on a switch or a stepper. Absent: it has no switch. */
  readonly stacks?: number;
  readonly maxStacks?: number;
  readonly onChange?: (stacks: number) => void;
  /** What a stack counts, under the stepper and in its name: "casts". Absent: they are stacks. */
  readonly noun?: string;
  /** What sets the stacks, where not this row, in place of its control: aiming, a `whileAiming` row's. */
  readonly setBy?: string;
  /** Beside the trigger: that the fight keeps the stacks as set, where it never meets it. */
  readonly note?: string;
  /** The player's stats it reads, under "Your Warframe" (ABA-315). Absent: it reads none. */
  readonly fields?: readonly (NumberFieldProps & { readonly key: string })[];
  /** Under its name, what the stats set come to: "100 of 150 energy set: under 90%". */
  readonly playerNote?: PlayerNote;
};

type Row = ReturnType<typeof useConditionalRow>;

/** Its stats' fields, named by the row and "Your Warframe" together. */
const Fields = ({
  fields,
  row,
}: {
  readonly fields: ConditionalRowProps['fields'];
  readonly row: Row;
}) =>
  fields !== undefined && (
    <div role="group" aria-labelledby={row.fieldsLabel} className={styles.fields}>
      <span id={row.fieldsId} className={styles.fieldsHead}>
        Your Warframe
      </span>
      {fields.map(({ key, ...field }) => (
        <NumberField key={key} {...field} />
      ))}
    </div>
  );

const Note = ({ note }: { readonly note: PlayerNote | undefined }) =>
  note !== undefined && (
    <span className={styles.playerNote}>
      {note.isWarning && (
        <span className={styles.warningIcon}>
          <Icon name="warning" />
        </span>
      )}
      {note.text}
    </span>
  );

/** A conditional, on one line: its source and trigger, the stats it reads and the stacks it starts with. */
export const ConditionalRow = (props: ConditionalRowProps) => {
  const row = useConditionalRow(props);
  return (
    <div className={props.fields === undefined ? styles.row : styles.withFields}>
      <span className={styles.title}>
        <strong id={row.nameId} className={styles.name}>
          {props.name}
        </strong>
        <span className={styles.trigger}>
          <DamageText>{props.trigger}</DamageText>
        </span>
        {props.note !== undefined && <span className={styles.note}>{props.note}</span>}
        <Note note={props.playerNote} />
      </span>
      <Fields fields={props.fields} row={row} />
      <span className={styles.control}>
        {props.setBy !== undefined && <span className={styles.note}>{props.setBy}</span>}
        {row.hasControl &&
          (row.isToggle ? <Switch {...row.toggle} /> : <Stepper {...row.stepper} />)}
        {row.noun !== undefined && (
          <span className={styles.note} aria-hidden>
            {row.noun}
          </span>
        )}
      </span>
    </div>
  );
};
