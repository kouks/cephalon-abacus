import { Button, Label, Popover, Select as AriaSelect, SelectValue } from 'react-aria-components';

import * as control from '../Control.css';
import type { FieldProps } from '../field';
import { FieldNotes } from '../FieldNotes/FieldNotes';
import { Icon } from '../Icon/Icon';
import { OptionList } from '../OptionList/OptionList';
import * as list from '../OptionList/OptionList.css';
import type { Option } from '../options';
import * as styles from './Select.css';
import { useSelect } from './Select.hooks';

export type SelectProps = FieldProps & {
  readonly options: readonly Option[];
  /** null: always empty, for a Select that adds, so it shows its placeholder again once it has. */
  readonly value?: string | null;
  readonly defaultValue?: string;
  readonly onChange?: (id: string) => void;
  readonly placeholder?: string;
  /** For a field whose neighbours say what it is: the picker's polarity. */
  readonly isLabelHidden?: boolean;
  /** Small, in a row of small controls: the run's window. */
  readonly size?: 'sm' | 'md';
};

/** One of a list too long to show at once, picked from a popover: a firing mode, a faction. */
export const Select = (props: SelectProps) => {
  const { select } = useSelect(props);
  return (
    <AriaSelect className={`${control.field} ${styles.root}`} {...select}>
      <Label className={props.isLabelHidden === true ? control.hidden : control.label}>
        {props.label}
      </Label>
      <Button className={`${control.focusRing} ${styles.trigger[props.size ?? 'md']}`}>
        <SelectValue className={styles.value} />
        <Icon name="chevronDown" />
      </Button>
      <FieldNotes {...props} />
      <Popover className={list.popover} offset={4}>
        <OptionList options={props.options} />
      </Popover>
    </AriaSelect>
  );
};
