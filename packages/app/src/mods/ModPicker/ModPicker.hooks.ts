import { useState } from 'react';
import { type Key, useDragAndDrop } from 'react-aria-components';

import { MOD_TYPE, RANK_TYPE } from '../drag';
import { mostRankOf, pickableOf, rankFor } from '../pickable';
import type { SlotKind } from '../problems';
import type { ModPickerProps } from './ModPicker';

const NOUNS: Readonly<Record<SlotKind, string>> = {
  mod: 'mods',
  exilus: 'exilus mods',
  arcane: 'arcanes',
};

/** The search and the rank, the modules they leave, and a pick by action or by drag. */
export const useModPicker = ({ weapon, kind, modules, equipped, onPick }: ModPickerProps) => {
  const [search, setSearch] = useState('');
  const most = mostRankOf(pickableOf({ weapon, kind, modules, equipped, search: '' }));
  const [rank, setRank] = useState(most);
  const pickable = pickableOf({ weapon, kind, modules, equipped, search });
  const byId = new Map(pickable.map(({ mod }) => [mod.id, mod]));
  const handleAction = (key: Key) => {
    const mod = byId.get(String(key));
    if (mod !== undefined) onPick(mod.id, rankFor(mod, rank));
  };
  const { dragAndDropHooks } = useDragAndDrop({
    getItems: (keys) =>
      [...keys].flatMap((key) => {
        const mod = byId.get(String(key));
        if (mod === undefined) return [];
        const at = String(rankFor(mod, rank));
        return [{ [MOD_TYPE]: mod.id, [RANK_TYPE]: at, 'text/plain': mod.name }];
      }),
  });
  const noun = NOUNS[kind];
  return {
    search,
    rank,
    most,
    pickable,
    dragAndDropHooks,
    searchLabel: `Search ${noun}`,
    listLabel: `${noun[0]?.toUpperCase() ?? ''}${noun.slice(1)} for ${weapon.name}`,
    emptyText: `No ${noun} for ${weapon.name} match "${search}".`,
    handleSearch: setSearch,
    // A cleared field is NaN: keep the rank it had.
    handleRank: (value: number) => {
      if (!Number.isNaN(value)) setRank(value);
    },
    handleAction,
  };
};
