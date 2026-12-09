import type { Key } from 'react-aria-components';

import type { ChipsProps } from './Chips';

/** Removing takes the selected chips, or the one whose button was pressed. */
export const useChips = ({ onRemove }: ChipsProps) => ({
  handleRemove: (keys: Set<Key>) => {
    for (const key of keys) onRemove(String(key));
  },
});
