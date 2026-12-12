import { DamageText } from '@/damage/DamageText/DamageText';
import { Stepper } from '@/ui/Stepper/Stepper';
import { Switch } from '@/ui/Switch/Switch';

import * as styles from './ConditionalRow.css';
import { useConditionalRow } from './ConditionalRow.hooks';

export type ConditionalRowProps = {
  /** Its module's, or its weapon's, name. */
  readonly name: string;
  /** What starts it, in words: "on kill". */
  readonly trigger: string;
  /** The stacks it starts the fight with. */
  readonly stacks: number;
  readonly maxStacks: number;
  /** What a stack counts, under the stepper and in its name: "casts". Absent: they are stacks. */
  readonly noun?: string;
  readonly onChange: (stacks: number) => void;
  /** What sets the stacks, where not this row, in place of its control: aiming, a `whileAiming` row's. */
  readonly setBy?: string;
  /** Beside the trigger: that the fight keeps the stacks as set, where it never meets it. */
  readonly note?: string;
};

/** A conditional, on one line: its source and trigger, and the stacks it starts with. */
export const ConditionalRow = (props: ConditionalRowProps) => {
  const row = useConditionalRow(props);
  return (
    <div className={styles.row}>
      <span className={styles.title}>
        <strong className={styles.name}>{props.name}</strong>
        <span className={styles.trigger}>
          <DamageText>{props.trigger}</DamageText>
        </span>
        {props.note !== undefined && <span className={styles.note}>{props.note}</span>}
      </span>
      <span className={styles.control}>
        {props.setBy !== undefined && <span className={styles.note}>{props.setBy}</span>}
        {props.setBy === undefined &&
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
