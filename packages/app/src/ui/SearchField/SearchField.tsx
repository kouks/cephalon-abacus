import { Button, Group, Input, Label, SearchField as AriaSearchField } from 'react-aria-components';

import * as control from '../Control.css';
import { type FieldProps, fieldStateOf } from '../field';
import { FieldNotes } from '../FieldNotes/FieldNotes';
import { Icon } from '../Icon/Icon';
import { defined } from '../props';
import * as styles from './SearchField.css';

export type SearchFieldProps = FieldProps & {
  readonly value?: string;
  readonly onChange?: (value: string) => void;
  readonly placeholder?: string;
  /** Focused as it shows: a list's search, as its popover opens. */
  readonly autoFocus?: boolean;
};

/**
 * A search: its label is for screen readers, as the icon and placeholder say what it is to
 * everyone else. Escape clears it.
 */
export const SearchField = (props: SearchFieldProps) => {
  const { label, value, onChange, placeholder, autoFocus } = props;
  return (
    <AriaSearchField
      className={`${control.field} ${styles.root}`}
      {...fieldStateOf(props)}
      {...defined({ value, onChange, autoFocus })}
    >
      <Label className={control.hidden}>{label}</Label>
      <Group className={control.box}>
        <span className={styles.icon}>
          <Icon name="search" />
        </span>
        <Input className={`${control.input} ${styles.input}`} placeholder={placeholder ?? label} />
        <Button className={styles.clear} aria-label="Clear search">
          <Icon name="close" />
        </Button>
      </Group>
      <FieldNotes {...props} />
    </AriaSearchField>
  );
};
