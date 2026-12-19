import { Group, Input, Label, NumberField as AriaNumberField } from 'react-aria-components';

import { DamageText } from '@/damage/DamageText/DamageText';
import { type Unit, UNITS } from '@/format/units';

import * as control from '../Control.css';
import { type FieldProps, fieldStateOf } from '../field';
import { FieldNotes } from '../FieldNotes/FieldNotes';
import { defined } from '../props';
import * as styles from './NumberField.css';

export type NumberFieldProps = FieldProps & {
  readonly value?: number;
  readonly defaultValue?: number;
  readonly onChange?: (value: number) => void;
  readonly minValue?: number;
  readonly maxValue?: number;
  readonly step?: number;
  /** A percentage is a fraction: 0.285 shows as 28.5%. */
  readonly unit?: Unit;
  /** The label in the box, before the value ("Runs 200"), to sit on one line with buttons. */
  readonly isLabelInside?: boolean;
  /** For screen readers alone, where what is around it says what it is. */
  readonly isLabelHidden?: boolean;
  /** Its description and error for screen readers alone, where what is beside it shows them. */
  readonly areNotesHidden?: boolean;
  /** What an empty field shows, muted: a count that a share beside it comes to. */
  readonly placeholder?: string;
  /** Small enough for a table's cell. */
  readonly isCompact?: boolean;
};

const boxClassOf = ({ isCompact }: NumberFieldProps) =>
  `${control.box} ${isCompact === true ? styles.compact : styles.box}`;

const labelClassOf = ({ isLabelInside, isLabelHidden }: NumberFieldProps) => {
  if (isLabelHidden === true) return control.hidden;
  return isLabelInside === true ? styles.inside : control.label;
};

/** A number in its unit: an enemy's level, a range in metres, a share in percent. */
export const NumberField = (props: NumberFieldProps) => {
  const { label, value, defaultValue, onChange, minValue, maxValue, step, unit = 'count' } = props;
  const { format, suffix, spoken } = UNITS[unit];
  const labelOf = (
    <Label className={labelClassOf(props)}>
      <DamageText>{label}</DamageText>
      {spoken !== undefined && ' '}
      {spoken !== undefined && <span className={control.hidden}>({spoken})</span>}
    </Label>
  );
  return (
    <AriaNumberField
      className={control.field}
      formatOptions={format}
      {...fieldStateOf(props)}
      {...defined({ value, defaultValue, onChange, minValue, maxValue, step })}
    >
      {props.isLabelInside !== true && labelOf}
      <Group className={boxClassOf(props)}>
        {props.isLabelInside === true && labelOf}
        <Input
          className={`${control.input} ${styles.input}`}
          {...defined({ placeholder: props.placeholder })}
        />
        {suffix !== undefined && (
          <span className={control.suffix} aria-hidden="true">
            {suffix}
          </span>
        )}
      </Group>
      <FieldNotes {...props} isHidden={props.areNotesHidden === true} />
    </AriaNumberField>
  );
};
