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
import { useMenu } from './Menu.hooks';

export type MenuProps = {
  /** The button that opens it: its text, or an icon with a label. */
  readonly trigger: ButtonProps;
  /** Each action, with an optional section and badge (a shortcut, a count), or, with `items`, a submenu of them: a graph's Series. */
  readonly items: readonly (Option & { readonly items?: readonly Option[] })[];
  readonly onAction: (id: string) => void;
};

type ItemProps = {
  readonly item: MenuProps['items'][number];
  readonly onAction: (key: Key) => void;
};

const Item = ({ item, onAction }: ItemProps) => {
  const row = (
    <MenuItem id={item.id} textValue={item.label} className={list.item}>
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
        <AriaMenu className={list.list} onAction={onAction}>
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
  const { handleAction } = useMenu(props);
  return (
    <MenuTrigger>
      <Button {...props.trigger} />
      <Popover className={list.popover} offset={4}>
        <AriaMenu className={list.list} onAction={handleAction}>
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
      </Popover>
    </MenuTrigger>
  );
};
