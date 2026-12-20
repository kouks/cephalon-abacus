import type { ReactNode, RefObject } from 'react';

import { Button } from '@/ui/Button/Button';
import { Icon } from '@/ui/Icon/Icon';
import { Menu } from '@/ui/Menu/Menu';

import { NavTab, type NavTabProps } from '../NavTab/NavTab';
import * as styles from './TabRow.css';
import { useTabRow } from './TabRow.hooks';

export type TabRowProps = {
  readonly navRef: RefObject<HTMLElement | null>;
  readonly builds: readonly NavTabProps[];
  readonly comparisons: readonly NavTabProps[];
  readonly onAdd: () => void;
  /** Absent with one build alone: there is nothing to compare. */
  readonly onCompare: (() => void) | undefined;
  /** What sits at its end: the archive's button, once it holds something. */
  readonly children?: ReactNode;
};

/** One kind's tabs, a list of its own name. */
const TabList = ({
  label,
  items,
}: {
  readonly label: string;
  readonly items: readonly NavTabProps[];
}) => (
  <ul aria-label={label} className={styles.list}>
    {items.map((item) => (
      <NavTab key={item.id} {...item} />
    ))}
  </ul>
);

const More = ({ text, items, onAction }: ReturnType<typeof useTabRow>['more']) => (
  <div data-more>
    <Menu
      trigger={{
        variant: 'ghost',
        children: (
          <>
            {text}
            <Icon name="chevronDown" />
          </>
        ),
      }}
      items={items}
      onAction={onAction}
    />
  </div>
);

/**
 * The builds' tabs and the comparisons', ruled off after them (ABA-486, ABA-487), each with the
 * button that adds one, on one row however many there are: those with no room are behind a menu
 * (ABA-616). On a phone they wrap.
 */
export const TabRow = (props: TabRowProps) => {
  const { builds, comparisons, more } = useTabRow(props);
  return (
    <nav ref={props.navRef} aria-label="Builds" className={styles.nav}>
      <div className={styles.group}>
        <TabList label="Builds" items={builds} />
        <Button variant="ghost" icon="plus" onPress={props.onAdd} data-tutorial="add-build">
          Build
        </Button>
      </div>
      {(props.onCompare !== undefined || comparisons.length > 0) && (
        <div className={styles.comparisons}>
          <TabList label="Comparisons" items={comparisons} />
          {props.onCompare !== undefined && (
            <Button variant="ghost" icon="plus" onPress={props.onCompare} data-tutorial="compare">
              Compare
            </Button>
          )}
        </div>
      )}
      {more.items.length > 0 && <More {...more} />}
      {Boolean(props.children) && <div className={styles.archive}>{props.children}</div>}
    </nav>
  );
};
