import { useState } from 'react';
import type { Key } from 'react-aria-components';

import { NONE } from '@/shell/warframe';
import type { Option } from '@/ui/options';

import { shardOptionsOf, type Strength, STRENGTHS } from '../shardOptions';
import type { ShardPickerProps } from './ShardPicker';

const NONE_OPTION: Option = { id: NONE, label: 'None' };

/**
 * The search and the strength the list shows, both as it opened until changed: switching strength
 * changes the list alone, not the slot's shard. None first, but while searching.
 */
export const useShardPicker = ({ shards, value, strength, onChange }: ShardPickerProps) => {
  const [search, setSearch] = useState('');
  const [switched, setSwitched] = useState<Strength>();
  const shown = switched ?? strength;
  const listed = shardOptionsOf(shards, shown, search);
  return {
    select: {
      value: value?.id ?? NONE,
      onChange: (key: Key | null) => {
        if (key !== null) onChange(String(key));
      },
      onOpenChange: () => {
        setSearch('');
        setSwitched(undefined);
      },
    },
    autocomplete: { inputValue: search, onInputChange: setSearch },
    strength: {
      value: shown,
      onChange: (id: string) => {
        setSwitched(STRENGTHS.find((each) => each.id === id)?.id);
      },
    },
    options: search.trim() === '' ? [NONE_OPTION, ...listed] : listed,
    emptyText: `No shard’s colour or bonus has "${search.trim()}".`,
  };
};
