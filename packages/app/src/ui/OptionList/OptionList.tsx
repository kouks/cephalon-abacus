import { Header, type Key, ListBox, ListBoxItem, ListBoxSection } from 'react-aria-components';

import { Icon } from '../Icon/Icon';
import { type Option, sectionsOf } from '../options';
import { defined } from '../props';
import * as styles from './OptionList.css';

export type OptionListProps = {
  readonly options: readonly Option[];
  /** Its name, where it stands alone rather than in a Select's or ComboBox's popover. */
  readonly label?: string;
  /** An option pressed, where it stands alone: a picker that adds what is picked. */
  readonly onAction?: (id: string) => void;
};

const Item = ({ option }: { readonly option: Option }) => (
  <ListBoxItem id={option.id} textValue={option.label} className={styles.item}>
    {({ isSelected }) => (
      <>
        <span className={styles.tick}>{isSelected && <Icon name="check" />}</span>
        <span className={styles.label}>{option.label}</span>
        {option.badge !== undefined && <span className={styles.badge}>{option.badge}</span>}
      </>
    )}
  </ListBoxItem>
);

/** The options of a Select or ComboBox, or a list of its own, under their sections, with badges. */
export const OptionList = ({ options, label, onAction }: OptionListProps) => (
  <ListBox
    className={styles.list}
    {...defined({
      'aria-label': label,
      onAction: onAction === undefined ? undefined : (key: Key) => onAction(String(key)),
    })}
  >
    {sectionsOf(options).map(({ name, options: listed }) =>
      name === undefined ? (
        listed.map((option) => <Item key={option.id} option={option} />)
      ) : (
        <ListBoxSection key={name} id={name}>
          <Header className={styles.header}>{name}</Header>
          {listed.map((option) => (
            <Item key={option.id} option={option} />
          ))}
        </ListBoxSection>
      ),
    )}
  </ListBox>
);
