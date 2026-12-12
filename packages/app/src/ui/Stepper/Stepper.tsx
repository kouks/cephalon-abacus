import { Button, Group, Input, Label, NumberField } from 'react-aria-components';

import { DamageText } from '@/damage/DamageText/DamageText';

import * as control from '../Control.css';
import { type FieldProps, fieldStateOf } from '../field';
import { FieldNotes } from '../FieldNotes/FieldNotes';
import { Icon } from '../Icon/Icon';
import { defined } from '../props';
import * as styles from './Stepper.css';

export type StepperProps = FieldProps & {
  readonly value?: number;
  readonly defaultValue?: number;
  readonly onChange?: (value: number) => void;
  /** The most stacks, shown after the count: 3/4. */
  readonly maxValue: number;
  readonly minValue?: number;
  /** Gives the label to screen readers alone, where the text beside the field says it. */
  readonly isLabelHidden?: boolean;
};

/** A count of stacks, between − and +; the arrow keys step it too. */
export const Stepper = (props: StepperProps) => {
  const { label, value, defaultValue, onChange, maxValue, minValue = 0, isLabelHidden } = props;
  return (
    <NumberField
      className={control.field}
      minValue={minValue}
      maxValue={maxValue}
      formatOptions={{ maximumFractionDigits: 0 }}
      {...fieldStateOf(props)}
      {...defined({ value, defaultValue, onChange })}
    >
      <Label className={isLabelHidden === true ? control.hidden : control.label}>
        <DamageText>{label}</DamageText>
      </Label>
      <Group className={`${control.box} ${styles.box}`}>
        <Button slot="decrement" className={styles.step}>
          <Icon name="minus" />
        </Button>
        <Input className={`${control.input} ${styles.count}`} />
        {/* The field says its most to screen readers itself, as aria-valuemax. */}
        <span className={styles.most} aria-hidden="true">
          /{maxValue}
        </span>
        <Button slot="increment" className={styles.step}>
          <Icon name="plus" />
        </Button>
      </Group>
      <FieldNotes {...props} />
    </NumberField>
  );
};
