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
    /** How many things it has, beside its label: a view's graphs. */
    readonly count?: number;
    readonly content: ReactNode;
  }[];
  /** What sits at the end of the tab row: the window a run's views share. */
  readonly actions?: ReactNode;
  readonly selected?: string;
  readonly onChange?: (id: string) => void;
};

/** Views of one thing, one at a time: builds side by side, a table or a breakdown. */
export const Tabs = (props: TabsProps) => {
  const { tabs } = useTabs(props);
  return (
    <AriaTabs className={styles.tabs} {...tabs}>
      <div className={styles.row}>
        <TabList className={styles.list} aria-label={props.label}>
          {props.tabs.map((tab) => (
            <Tab key={tab.id} id={tab.id} className={styles.tab}>
              {/* A space before the count, so its name reads "Graphs 2". */}
              {tab.count === undefined ? tab.label : `${tab.label} `}
              {tab.count !== undefined && <span className={styles.count}>{tab.count}</span>}
            </Tab>
          ))}
        </TabList>
        {props.actions !== undefined && <div className={styles.actions}>{props.actions}</div>}
      </div>
      {props.tabs.map((tab) => (
        <TabPanel key={tab.id} id={tab.id} className={styles.panel}>
          {tab.content}
        </TabPanel>
      ))}
    </AriaTabs>
  );
};
