import { useState } from 'react';

import type { SearchListProps } from './SearchList';

/** The search, and the options whose name it finds. */
export const useSearchList = ({ options }: SearchListProps) => {
  const [search, setSearch] = useState('');
  const words = search.trim().toLowerCase();
  return {
    search,
    options: options.filter(({ label }) => label.toLowerCase().includes(words)),
    emptyText: `None is called "${search}".`,
    handleSearch: setSearch,
  };
};
