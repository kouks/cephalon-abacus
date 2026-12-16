import {
  type Key,
  Header,
  Menu as AriaMenu,
  MenuItem,
  MenuSection,
  MenuTrigger,
  Popover,
  SubmenuTrigger,
} from 'react-aria-components';

import { Button, type ButtonProps } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import * as list from '../OptionList/OptionList.css';
import { type Option, sectionsOf } from '../options';
import { defined } from '../props';
import { useMenu } from './Menu.hooks';

/** An action, or with `isChecked` a setting it turns on or off, or with `items` a submenu. */
type MenuItemOption = Option & {
  readonly isChecked?: boolean;
  /** It can't be pressed: the menu's `foot` says why. */
  readonly isDisabled?: boolean;
  readonly items?: readonly MenuItemOption[];
};

export type MenuProps = {
  /** The button that opens it: its text, or an icon with a label. */
  readonly trigger: ButtonProps;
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

const Item = ({ item, onAction }: ItemProps) => {
  const row = (
    <MenuItem
      id={item.id}
      textValue={item.label}
      isDisabled={item.isDisabled === true}
      className={item.isChecked === undefined ? list.item : list.items.check}
    >
      {item.isChecked !== undefined && (
        <span className={list.mark}>{item.isChecked && <Icon name="check" />}</span>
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

/** Actions behind a button, some in a submenu: a graph's, an events lane's, a build tab's. */
export const Menu = (props: MenuProps) => {
  const { handleAction, foot } = useMenu(props);
  return (
    <MenuTrigger {...defined({ isOpen: props.isOpen, onOpenChange: props.onOpenChange })}>
      <Button {...props.trigger} />
      <Popover className={list.popover} offset={4}>
        <AriaMenu
          className={list.list}
          onAction={handleAction}
          {...checksOf(props.items)}
          {...foot.menu}
        >
          {sectionsOf(props.items).map(({ name, options }) =>
            name === undefined ? (
              options.map((item) => <Item key={item.id} item={item} onAction={handleAction} />)
            ) : (
              <MenuSection key={name} id={name}>
                <Header className={list.header}>{name}</Header>
                {options.map((item) => (
                  <Item key={item.id} item={item} onAction={handleAction} />
                ))}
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
