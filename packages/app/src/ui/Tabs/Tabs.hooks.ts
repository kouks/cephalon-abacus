import type { Key } from 'react-aria-components';

import { defined } from '../props';
import type { TabsProps } from './Tabs';

/** Tab ids are strings; React Aria's keys may be numbers. */
export const useTabs = ({ selected, onChange }: TabsProps) => ({
  tabs: {
    ...defined({ selectedKey: selected }),
    ...(onChange !== undefined && { onSelectionChange: (key: Key) => onChange(String(key)) }),
  },
});
