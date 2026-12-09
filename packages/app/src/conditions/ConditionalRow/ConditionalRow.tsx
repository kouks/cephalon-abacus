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
  /** What it does: its module's description. */
  readonly lines: readonly string[];
  readonly onChange: (stacks: number) => void;
  /** Why the stacks can't be set here: aiming sets a `whileAiming` row. */
  readonly disabledReason?: string;
  /** Why the fight leaves the stacks as set, where it never meets the trigger. */
  readonly description?: string;
};

/** A conditional: its source and trigger, the stacks it starts with, and what it does. */
export const ConditionalRow = (props: ConditionalRowProps) => {
  const row = useConditionalRow(props);
  return (
    <div className={styles.row}>
      <span className={styles.title}>
        <strong className={styles.name}>{props.name}</strong>
        <span className={styles.trigger}>{props.trigger}</span>
      </span>
      <span className={styles.control}>
        {row.isToggle ? <Switch {...row.toggle} /> : <Stepper {...row.stepper} />}
      </span>
      {props.lines.length > 0 && (
        <ul className={styles.lines}>
          {props.lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
    </div>
  );
};
