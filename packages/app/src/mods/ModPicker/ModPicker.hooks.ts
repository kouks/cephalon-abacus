import { useState } from 'react';
import { type Key, useDragAndDrop } from 'react-aria-components';

import { MOD_TYPE, RANK_TYPE } from '../drag';
import { maxRankOf, pickableOf } from '../pickable';
import type { SlotKind } from '../problems';
import type { ModPickerProps } from './ModPicker';

const NOUNS: Readonly<Record<SlotKind, string>> = {
  mod: 'mods',
  exilus: 'exilus mods',
  arcane: 'arcanes',
};

/** The search, the modules it leaves, and a pick by action or by drag, each at its max rank. */
export const useModPicker = ({ weapon, kind, modules, equipped, onPick }: ModPickerProps) => {
  const [search, setSearch] = useState('');
  const pickable = pickableOf({ weapon, kind, modules, equipped, search });
  const byId = new Map(pickable.map(({ mod }) => [mod.id, mod]));
  const handleAction = (key: Key) => {
    const mod = byId.get(String(key));
    if (mod !== undefined) onPick(mod.id, maxRankOf(mod));
  };
  const { dragAndDropHooks } = useDragAndDrop({
    getItems: (keys) =>
      [...keys].flatMap((key) => {
        const mod = byId.get(String(key));
        if (mod === undefined) return [];
        const at = String(maxRankOf(mod));
        return [{ [MOD_TYPE]: mod.id, [RANK_TYPE]: at, 'text/plain': mod.name }];
      }),
  });
  const noun = NOUNS[kind];
  return {
    search,
    pickable,
    dragAndDropHooks,
    searchLabel: `Search ${noun}`,
    listLabel: `${noun[0]?.toUpperCase() ?? ''}${noun.slice(1)} for ${weapon.name}`,
    emptyText: `No ${noun} for ${weapon.name} match "${search}".`,
    handleSearch: setSearch,
    handleAction,
  };
};
