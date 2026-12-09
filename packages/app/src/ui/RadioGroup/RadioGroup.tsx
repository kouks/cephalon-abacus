import {
  Label,
  RadioButton,
  RadioField,
  RadioGroup as AriaRadioGroup,
} from 'react-aria-components';

import * as control from '../Control.css';
import { type FieldProps, fieldStateOf } from '../field';
import { FieldNotes } from '../FieldNotes/FieldNotes';
import { defined } from '../props';
import * as styles from './RadioGroup.css';

export type RadioGroupProps = FieldProps & {
  readonly options: readonly { readonly id: string; readonly label: string }[];
  readonly value?: string;
  readonly defaultValue?: string;
  readonly onChange?: (id: string) => void;
  readonly orientation?: 'horizontal' | 'vertical';
};

/** One of a few, each shown with its label: which layer the hits meet. */
export const RadioGroup = (props: RadioGroupProps) => {
  const { label, options, value, defaultValue, onChange, orientation = 'vertical' } = props;
  return (
    <AriaRadioGroup
      className={`${control.field} ${styles.group}`}
      orientation={orientation}
      {...fieldStateOf(props)}
      {...defined({ value, defaultValue, onChange })}
    >
      <Label className={control.label}>{label}</Label>
      <div className={styles.radios} data-orientation={orientation}>
        {options.map((option) => (
          <RadioField key={option.id} value={option.id}>
            <RadioButton className={styles.radio}>
              <span className={styles.dot} />
              {option.label}
            </RadioButton>
          </RadioField>
        ))}
      </div>
      <FieldNotes {...props} />
    </AriaRadioGroup>
  );
};
