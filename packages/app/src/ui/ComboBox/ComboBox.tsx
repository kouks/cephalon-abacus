import {
  Button,
  ComboBox as AriaComboBox,
  Group,
  Input,
  Label,
  Popover,
} from 'react-aria-components';

import * as control from '../Control.css';
import type { FieldProps } from '../field';
import { FieldNotes } from '../FieldNotes/FieldNotes';
import { Icon } from '../Icon/Icon';
import { OptionList } from '../OptionList/OptionList';
import * as list from '../OptionList/OptionList.css';
import type { Option } from '../options';
import * as styles from './ComboBox.css';
import { useComboBox } from './ComboBox.hooks';

export type ComboBoxProps = FieldProps & {
  readonly options: readonly Option[];
  /** null: nothing picked, so it shows its placeholder: a riven's stat before one is (ABA-499). */
  readonly value?: string | null;
  readonly defaultValue?: string;
  readonly onChange?: (id: string) => void;
  readonly placeholder?: string;
  /** For a field whose neighbours say what it is: a riven's stat, in its fieldset. */
  readonly isLabelHidden?: boolean;
};

/** One of many, found by typing: a weapon, an enemy. Down opens the list; typing filters it. */
export const ComboBox = (props: ComboBoxProps) => {
  const { comboBox } = useComboBox(props);
  return (
    <AriaComboBox className={control.field} {...comboBox}>
      <Label className={props.isLabelHidden === true ? control.hidden : control.label}>
        {props.label}
      </Label>
      <Group className={control.box}>
        <Input className={control.input} placeholder={props.placeholder ?? ''} />
        <Button className={styles.open}>
          <Icon name="chevronDown" />
        </Button>
      </Group>
      <FieldNotes {...props} />
      <Popover className={list.popover} offset={4}>
        <OptionList options={props.options} />
      </Popover>
    </AriaComboBox>
  );
};
