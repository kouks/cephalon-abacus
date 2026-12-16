import { isValidElement, type ReactElement } from 'react';
import {
  type Key,
  Header,
  Menu as AriaMenu,
  MenuItem,
  MenuSection,
  MenuTrigger,
  Popover,
  Separator,
  SubmenuTrigger,
} from 'react-aria-components';

import { Button, type ButtonProps } from '../Button/Button';
import { Icon, type IconProps } from '../Icon/Icon';
import * as list from '../OptionList/OptionList.css';
import { type Option, sectionsOf } from '../options';
import { defined } from '../props';
import * as styles from './Menu.css';
import { useMenu } from './Menu.hooks';

/** An action, or with `isChecked` a setting it turns on or off, or with `items` a submenu. */
type MenuItemOption = Omit<Option, 'icon'> & {
  /** Drawn before its label, muted (ABA-501). */
  readonly icon?: IconProps['name'];
  /** Items of a group sit together, a rule between groups: a group with no items has none. */
  readonly group?: string;
  /** What deletes, in the danger colour. */
  readonly tone?: 'danger';
  readonly isChecked?: boolean;
  /** It can't be pressed: the menu's `foot` says why. */
  readonly isDisabled?: boolean;
  readonly items?: readonly MenuItemOption[];
};

export type MenuProps = {
  /** The button that opens it: its text, or an icon with a label; or the caller's own. */
  readonly trigger: ButtonProps | ReactElement;
  /**
   * Each action, with an optional section and badge (a shortcut, a count), or, with `items`, a
   * submenu of them: a graph's Series. A (sub)menu whose items all have `isChecked` is of
   * settings, each ticked while on, and stays open as they are toggled.
   */
  readonly items: readonly MenuItemOption[];
  readonly onAction: (id: string) => void;
  /** A line under the items, which describes the menu: why some can't be pressed. */
  readonly foot?: string;
  /** Opened from outside too, as a right-click on what it acts on opens it (ABA-477). */
  readonly isOpen?: boolean;
  readonly onOpenChange?: (isOpen: boolean) => void;
};

/** A list of settings is checkboxes, which a press toggles (`onAction`) without closing it. */
const checksOf = (items: readonly MenuItemOption[]) =>
  items.every((item) => item.isChecked !== undefined)
    ? {
        selectionMode: 'multiple' as const,
        selectedKeys: items.filter((item) => item.isChecked).map((item) => item.id),
        shouldCloseOnSelect: false,
      }
    : {};

type ItemProps = {
  readonly item: MenuProps['items'][number];
  readonly onAction: (key: Key) => void;
};

const classOf = ({ isChecked, tone }: MenuItemOption) => {
  if (isChecked !== undefined) return list.items.check;
  return tone === 'danger' ? styles.danger : list.item;
};

const Item = ({ item, onAction }: ItemProps) => {
  const row = (
    <MenuItem
      id={item.id}
      textValue={item.label}
      isDisabled={item.isDisabled === true}
      className={classOf(item)}
    >
      {item.isChecked !== undefined && (
        <span className={list.mark}>{item.isChecked && <Icon name="check" />}</span>
      )}
      {item.icon !== undefined && (
        <span className={styles.icon}>
          <Icon name={item.icon} />
        </span>
      )}
      <span className={list.label}>{item.label}</span>
      {item.badge !== undefined && <span className={list.badge}>{item.badge}</span>}
      {item.items !== undefined && <Icon name="chevronRight" />}
    </MenuItem>
  );
  if (item.items === undefined) return row;
  return (
    <SubmenuTrigger>
      {row}
      <Popover className={list.popover} offset={-4}>
        <AriaMenu className={list.list} onAction={onAction} {...checksOf(item.items)}>
          {item.items.map((each) => (
            <Item key={each.id} item={each} onAction={onAction} />
          ))}
        </AriaMenu>
      </Popover>
    </SubmenuTrigger>
  );
};

/** The items, a rule before each that starts another group than the one before it's. */
const ruled = (items: readonly MenuItemOption[], onAction: (key: Key) => void) =>
  items.flatMap((item, at) => [
    ...(at > 0 && item.group !== items[at - 1]?.group
      ? [<Separator key={`rule-${item.id}`} className={styles.rule} />]
      : []),
    <Item key={item.id} item={item} onAction={onAction} />,
  ]);

/** Actions behind a button, some in a submenu: a graph's, an events lane's, a build tab's. */
export const Menu = (props: MenuProps) => {
  const { handleAction, foot } = useMenu(props);
  return (
    <MenuTrigger {...defined({ isOpen: props.isOpen, onOpenChange: props.onOpenChange })}>
      {isValidElement(props.trigger) ? props.trigger : <Button {...props.trigger} />}
      <Popover className={list.popover} offset={4}>
        <AriaMenu
          className={list.list}
          onAction={handleAction}
          {...checksOf(props.items)}
          {...foot.menu}
        >
          {sectionsOf(props.items).map(({ name, options }) =>
            name === undefined ? (
              ruled(options, handleAction)
            ) : (
              <MenuSection key={name} id={name}>
                <Header className={list.header}>{name}</Header>
                {ruled(options, handleAction)}
              </MenuSection>
            ),
          )}
        </AriaMenu>
        {foot.line !== undefined && (
          <p id={foot.line.id} className={list.foot}>
            {foot.line.text}
          </p>
        )}
      </Popover>
    </MenuTrigger>
  );
};
