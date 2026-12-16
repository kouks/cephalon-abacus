import { CheckboxButton, CheckboxField } from 'react-aria-components';

import { DamageText } from '@/damage/DamageText/DamageText';

import { type FieldProps, fieldStateOf } from '../field';
import { FieldNotes } from '../FieldNotes/FieldNotes';
import { Icon } from '../Icon/Icon';
import { defined } from '../props';
import * as styles from './Checkbox.css';

export type CheckboxProps = FieldProps & {
  readonly isSelected?: boolean;
  readonly defaultSelected?: boolean;
  readonly onChange?: (isSelected: boolean) => void;
  /** A muted word before the label: "or", in a choice of one. */
  readonly lead?: string;
  /** What it is, at the row's end, muted, part of its name: a buff's "2x damage taken". */
  readonly detail?: string;
  /** Its description and why it is disabled for screen readers alone, where its group says them. */
  readonly areNotesHidden?: boolean;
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
            {/* The spaces between the parts are text of their own, so its name reads "or Reap 2x". */}
            {props.lead !== undefined && <span className={styles.lead}>{props.lead}</span>}
            {props.lead !== undefined && ' '}
            <DamageText>{label}</DamageText>
            {props.detail !== undefined && ' '}
            {props.detail !== undefined && (
              <span className={styles.detail}>
                <DamageText>{props.detail}</DamageText>
              </span>
            )}
          </>
        )}
      </CheckboxButton>
      <span className={styles.notes}>
        <FieldNotes {...props} isHidden={props.areNotesHidden === true} />
      </span>
    </CheckboxField>
  );
};
