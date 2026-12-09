import type { ReactNode } from 'react';
import { Button, Disclosure as AriaDisclosure, DisclosurePanel } from 'react-aria-components';

import { Icon } from '../Icon/Icon';
import { defined } from '../props';
import * as styles from './Disclosure.css';

export type DisclosureProps = {
  /** What opening it shows: "4 more factors at 1x". */
  readonly title: string;
  readonly children: ReactNode;
  readonly defaultExpanded?: boolean;
};

/** Detail kept out of the way until it is asked for. */
export const Disclosure = ({ title, children, defaultExpanded }: DisclosureProps) => (
  <AriaDisclosure className={styles.disclosure} {...defined({ defaultExpanded })}>
    <Button slot="trigger" className={styles.trigger}>
      <span className={styles.chevron}>
        <Icon name="chevronRight" />
      </span>
      {title}
    </Button>
    <DisclosurePanel className={styles.panel}>{children}</DisclosurePanel>
  </AriaDisclosure>
);
