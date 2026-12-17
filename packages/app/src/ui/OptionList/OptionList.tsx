import type { ReactNode } from 'react';
import {
  Header,
  type Key,
  ListBox,
  ListBoxItem,
  ListBoxSection,
  type Selection,
} from 'react-aria-components';

import { DamageText } from '@/damage/DamageText/DamageText';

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
  /** The one chosen, where it stands alone as a choice: the faction a target is of. */
  readonly selected?: string;
  readonly onSelect?: (id: string) => void;
  /**
   * How the chosen one shows: ticked on its left, or, as a step of a walk, barred, with a chevron
   * to the next step on its right.
   */
  readonly variant?: 'tick' | 'step';
  /** What it shows with no options: a search that found none. */
  readonly emptyState?: ReactNode;
};

const MARKS = { tick: 'check', step: 'chevronRight' } as const;

/** Single selection where it is a choice, none where it is a picker or a popover's. */
const selectionOf = ({ selected, onSelect }: OptionListProps) =>
  onSelect === undefined
    ? {}
    : {
        selectionMode: 'single' as const,
        disallowEmptySelection: true,
        selectedKeys: selected === undefined ? [] : [selected],
        onSelectionChange: (keys: Selection) => {
          if (keys !== 'all') for (const key of keys) onSelect(String(key));
        },
      };

type ItemProps = { readonly option: Option; readonly variant: keyof typeof MARKS };

/** Its name and its value, where its label isn't all it is. */
const nameOf = ({ name, detail }: Option) =>
  name === undefined ? undefined : [name, ...(detail === undefined ? [] : [detail])].join(', ');

const Item = ({ option, variant }: ItemProps) => (
  <ListBoxItem
    id={option.id}
    textValue={option.name ?? option.label}
    className={`${styles.items[variant]} ${option.isMuted === true ? styles.muted : ''}`}
    {...defined({ 'aria-label': nameOf(option) })}
  >
    {({ isSelected }) => (
      <>
        <span className={styles.mark}>{isSelected && <Icon name={MARKS[variant]} />}</span>
        {option.icon !== undefined && (
          <span aria-hidden="true" className={styles.icon}>
            {option.icon}
          </span>
        )}
        <span className={styles.label}>
          <DamageText>{option.label}</DamageText>
        </span>
        {option.badge !== undefined && <span className={styles.badge}>{option.badge}</span>}
        {option.detail !== undefined && <span className={styles.detail}>{option.detail}</span>}
      </>
    )}
  </ListBoxItem>
);

/**
 * The options of a Select or ComboBox, or a list of its own, under their sections, with badges:
 * one that adds what is pressed, or one that keeps a choice.
 */
export const OptionList = (props: OptionListProps) => {
  const { options, label, onAction, variant = 'tick', emptyState } = props;
  return (
    <ListBox
      className={styles.list}
      {...defined({
        'aria-label': label,
        onAction: onAction === undefined ? undefined : (key: Key) => onAction(String(key)),
        renderEmptyState: emptyState === undefined ? undefined : () => emptyState,
      })}
      {...selectionOf(props)}
    >
      {sectionsOf(options).map(({ name, options: listed }) =>
        name === undefined ? (
          listed.map((option) => <Item key={option.id} option={option} variant={variant} />)
        ) : (
          <ListBoxSection key={name} id={name}>
            <Header className={styles.header}>{name}</Header>
            {listed.map((option) => (
              <Item key={option.id} option={option} variant={variant} />
            ))}
          </ListBoxSection>
        ),
      )}
    </ListBox>
  );
};
