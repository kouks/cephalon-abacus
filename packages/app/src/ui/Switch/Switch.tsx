import { SwitchButton, SwitchField } from 'react-aria-components';

import * as control from '../Control.css';
import { type FieldProps, fieldStateOf } from '../field';
import { FieldNotes } from '../FieldNotes/FieldNotes';
import { defined } from '../props';
import * as styles from './Switch.css';

export type SwitchProps = Omit<FieldProps, 'errorMessage'> & {
  readonly isSelected?: boolean;
  readonly defaultSelected?: boolean;
  readonly onChange?: (isSelected: boolean) => void;
  /** Gives the label to screen readers alone, where the text beside the switch says it. */
  readonly isLabelHidden?: boolean;
  /** Words beside it for each state, where a label above it names it: "On", "Off". */
  readonly states?: { readonly on: string; readonly off: string };
};

/** A setting that takes effect at once: Aiming, Swap to Incarnon form. */
export const Switch = (props: SwitchProps) => {
  const { label, isSelected, defaultSelected, onChange, isLabelHidden, states } = props;
  return (
    <SwitchField
      className={styles.root}
      {...fieldStateOf(props)}
      {...defined({ isSelected, defaultSelected, onChange })}
    >
      <SwitchButton className={styles.button}>
        {({ isSelected: isOn }) => (
          <>
            <span className={styles.track}>
              <span className={styles.thumb} />
            </span>
            {isLabelHidden === true ? <span className={control.hidden}>{label}</span> : label}
            {states !== undefined && (
              <span aria-hidden="true">{isOn ? states.on : states.off}</span>
            )}
          </>
        )}
      </SwitchButton>
      <span className={styles.notes}>
        <FieldNotes {...props} />
      </span>
    </SwitchField>
  );
};
