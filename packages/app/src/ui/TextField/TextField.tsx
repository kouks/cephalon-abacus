import { Input, Label, TextField as AriaTextField } from 'react-aria-components';

import * as control from '../Control.css';
import { type FieldProps, fieldStateOf } from '../field';
import { FieldNotes } from '../FieldNotes/FieldNotes';
import { defined } from '../props';

export type TextFieldProps = FieldProps & {
  readonly value?: string;
  readonly defaultValue?: string;
  readonly onChange?: (value: string) => void;
  readonly placeholder?: string;
};

/** A line of text: a build's name. */
export const TextField = (props: TextFieldProps) => {
  const { label, value, defaultValue, onChange, placeholder } = props;
  return (
    <AriaTextField
      className={control.field}
      {...fieldStateOf(props)}
      {...defined({ value, defaultValue, onChange })}
    >
      <Label className={control.label}>{label}</Label>
      <Input className={control.textBox} {...defined({ placeholder })} />
      <FieldNotes {...props} />
    </AriaTextField>
  );
};
