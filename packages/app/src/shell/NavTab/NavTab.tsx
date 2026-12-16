import type { MouseEvent } from 'react';

import { Button } from '@/ui/Button/Button';
import { Menu, type MenuProps } from '@/ui/Menu/Menu';

import * as styles from './NavTab.css';
import { useNavTab } from './NavTab.hooks';

export type NavTabProps = {
  readonly id: string;
  /** Which tabs it takes the place of when dropped: a build's drop only on a build's. */
  readonly kind: 'build' | 'comparison';
  /** What it says: "A · Felarx", "A · Compare". */
  readonly label: string;
  readonly tab: { readonly isCurrent: boolean; readonly onPress: () => void };
  readonly actions: MenuProps;
  readonly handleContextMenu: (event: MouseEvent) => void;
  /** The tab of `id` dropped on this one, to take its place. */
  readonly onMove: (id: string, to: string) => void;
};

/**
 * A build's or comparison's tab and its menu, dragged to move it, and lit while one of its kind is
 * dragged over it, whose place it takes when dropped (ABA-489). A right-click on it opens its menu.
 */
export const NavTab = (props: NavTabProps) => {
  const { item } = useNavTab(props);
  return (
    <li {...item} className={styles.item}>
      <Button variant="ghost" {...props.tab}>
        {props.label}
      </Button>
      <Menu {...props.actions} />
    </li>
  );
};
