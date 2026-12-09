import type { Key } from 'react-aria-components';

import type { MenuProps } from './Menu';

/** Item ids are strings; React Aria's keys may be numbers. */
export const useMenu = ({ onAction }: MenuProps) => ({
  handleAction: (key: Key) => onAction(String(key)),
});
