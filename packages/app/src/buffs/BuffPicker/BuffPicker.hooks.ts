import { useId, useState } from 'react';

import { sectionsOf } from '@/ui/options';

import { buffOptions } from '../buffs';
import type { BuffPickerProps } from './BuffPicker';

/** The search, and the buffs whose name it finds, by section, each ticked while in the fight. */
export const useBuffPicker = ({ modules, added, onChange }: BuffPickerProps) => {
  const [search, setSearch] = useState('');
  const baseId = useId();
  const words = search.trim().toLowerCase();
  const found = buffOptions(modules).filter(({ label }) => label.toLowerCase().includes(words));
  return {
    search,
    sections: sectionsOf(found).map(({ name = '', options }, index) => ({
      id: `${baseId}-${String(index)}`,
      name,
      options: options.map(({ id, label }) => ({
        id,
        label,
        isSelected: added.includes(id),
        onChange: (isAdded: boolean) => {
          onChange(id, isAdded);
        },
      })),
    })),
    emptyText: `None is called "${search}".`,
    handleSearch: setSearch,
  };
};
