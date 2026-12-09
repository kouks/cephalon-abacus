import { Header, ListBox, ListBoxItem, ListBoxSection } from 'react-aria-components';

import { Icon } from '../Icon/Icon';
import { type Option, sectionsOf } from '../options';
import * as styles from './OptionList.css';

export type OptionListProps = { readonly options: readonly Option[] };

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

/** The options of a Select or ComboBox, under their sections, each with its badge. */
export const OptionList = ({ options }: OptionListProps) => (
  <ListBox className={styles.list}>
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
