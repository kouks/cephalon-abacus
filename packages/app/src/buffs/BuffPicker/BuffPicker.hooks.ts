import { useState } from 'react';

import { buffOptions } from '../buffs';
import type { BuffPickerProps } from './BuffPicker';

/** The search, and the buffs whose name it finds. */
export const useBuffPicker = ({ modules, added }: BuffPickerProps) => {
  const [search, setSearch] = useState('');
  const words = search.trim().toLowerCase();
  return {
    search,
    options: buffOptions(modules, added).filter(({ label }) => label.toLowerCase().includes(words)),
    emptyText:
      words === '' ? 'Every buff and debuff is in the fight.' : `None is called "${search}".`,
    handleSearch: setSearch,
  };
};
