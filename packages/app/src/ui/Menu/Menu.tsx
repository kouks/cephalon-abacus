import {
  Header,
  Menu as AriaMenu,
  MenuItem,
  MenuSection,
  MenuTrigger,
  Popover,
} from 'react-aria-components';

import { Button, type ButtonProps } from '../Button/Button';
import * as list from '../OptionList/OptionList.css';
import { type Option, sectionsOf } from '../options';
import { useMenu } from './Menu.hooks';

export type MenuProps = {
  /** The button that opens it: its text, or an icon with a label. */
  readonly trigger: ButtonProps;
  /** Each action, with an optional section and badge (a shortcut, a count). */
  readonly items: readonly Option[];
  readonly onAction: (id: string) => void;
};

const Item = ({ item }: { readonly item: Option }) => (
  <MenuItem id={item.id} textValue={item.label} className={list.item}>
    <span className={list.label}>{item.label}</span>
    {item.badge !== undefined && <span className={list.badge}>{item.badge}</span>}
  </MenuItem>
);

/** Actions behind a button: add a graph, add a series, a build tab's actions. */
export const Menu = (props: MenuProps) => {
  const { handleAction } = useMenu(props);
  return (
    <MenuTrigger>
      <Button {...props.trigger} />
      <Popover className={list.popover} offset={4}>
        <AriaMenu className={list.list} onAction={handleAction}>
          {sectionsOf(props.items).map(({ name, options }) =>
            name === undefined ? (
              options.map((item) => <Item key={item.id} item={item} />)
            ) : (
              <MenuSection key={name} id={name}>
                <Header className={list.header}>{name}</Header>
                {options.map((item) => (
                  <Item key={item.id} item={item} />
                ))}
              </MenuSection>
            ),
          )}
        </AriaMenu>
      </Popover>
    </MenuTrigger>
  );
};
