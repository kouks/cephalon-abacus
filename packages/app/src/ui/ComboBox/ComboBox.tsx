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
  readonly value?: string;
  readonly defaultValue?: string;
  readonly onChange?: (id: string) => void;
  readonly placeholder?: string;
};

/** One of many, found by typing: a weapon, an enemy. Down opens the list; typing filters it. */
export const ComboBox = (props: ComboBoxProps) => {
  const { comboBox } = useComboBox(props);
  return (
    <AriaComboBox className={control.field} {...comboBox}>
      <Label className={control.label}>{props.label}</Label>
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
