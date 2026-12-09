import type { ReactNode } from 'react';
import { Tab, TabList, TabPanel, Tabs as AriaTabs } from 'react-aria-components';

import * as styles from './Tabs.css';
import { useTabs } from './Tabs.hooks';

export type TabsProps = {
  /** What the tabs switch between, for screen readers: "Builds". */
  readonly label: string;
  readonly tabs: readonly {
    readonly id: string;
    readonly label: string;
    readonly content: ReactNode;
  }[];
  readonly selected?: string;
  readonly onChange?: (id: string) => void;
};

/** Views of one thing, one at a time: builds side by side, a table or a breakdown. */
export const Tabs = (props: TabsProps) => {
  const { tabs } = useTabs(props);
  return (
    <AriaTabs className={styles.tabs} {...tabs}>
      <TabList className={styles.list} aria-label={props.label}>
        {props.tabs.map((tab) => (
          <Tab key={tab.id} id={tab.id} className={styles.tab}>
            {tab.label}
          </Tab>
        ))}
      </TabList>
      {props.tabs.map((tab) => (
        <TabPanel key={tab.id} id={tab.id} className={styles.panel}>
          {tab.content}
        </TabPanel>
      ))}
    </AriaTabs>
  );
};
