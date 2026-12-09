import { CheckboxButton, CheckboxField } from 'react-aria-components';

import { type FieldProps, fieldStateOf } from '../field';
import { FieldNotes } from '../FieldNotes/FieldNotes';
import { Icon } from '../Icon/Icon';
import { defined } from '../props';
import * as styles from './Checkbox.css';

export type CheckboxProps = FieldProps & {
  readonly isSelected?: boolean;
  readonly defaultSelected?: boolean;
  readonly onChange?: (isSelected: boolean) => void;
};

/** One thing on or off among others: a buff, a condition. */
export const Checkbox = (props: CheckboxProps) => {
  const { label, isSelected, defaultSelected, onChange } = props;
  return (
    <CheckboxField
      className={styles.root}
      {...fieldStateOf(props)}
      {...defined({ isSelected, defaultSelected, onChange })}
    >
      <CheckboxButton className={styles.button}>
        {({ isSelected: isOn }) => (
          <>
            <span className={styles.box}>{isOn && <Icon name="check" />}</span>
            {label}
          </>
        )}
      </CheckboxButton>
      <span className={styles.notes}>
        <FieldNotes {...props} />
      </span>
    </CheckboxField>
  );
};
