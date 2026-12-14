import { useId } from 'react';
import type { Key } from 'react-aria-components';

import type { MenuProps } from './Menu';

/** Item ids are strings; React Aria's keys may be numbers. The foot line describes the menu. */
export const useMenu = ({ onAction, foot }: MenuProps) => {
  const id = useId();
  return {
    handleAction: (key: Key) => onAction(String(key)),
    foot:
      foot === undefined
        ? { menu: {} }
        : { menu: { 'aria-describedby': id }, line: { id, text: foot } },
  };
};
