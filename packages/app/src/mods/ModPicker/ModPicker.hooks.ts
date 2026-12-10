import { useEffect, useRef, useState } from 'react';
import { type Key, useDragAndDrop } from 'react-aria-components';

import { MOD_TYPE, RANK_TYPE } from '../drag';
import type { Module, Polarity } from '@abacus/data/schema/module';
import { polaritySchema } from '@abacus/data/schema/module';

import { maxRankOf, pickableOf, type PickOrder } from '../pickable';
import { wheeledLeft } from '../wheel';
import type { SlotKind } from '../problems';
import type { ModPickerProps } from './ModPicker';

const ANY = 'any';

/** Every polarity a mod can have: a universal one is a slot's alone. */
const POLARITY_OPTIONS = [
  { id: ANY, label: 'Any polarity' },
  ...polaritySchema.options
    .filter((polarity) => polarity !== 'universal')
    .map((id) => ({ id, label: `${id[0]?.toUpperCase() ?? ''}${id.slice(1)}` })),
];

const ORDER_OPTIONS = [
  { id: 'name', label: 'Name' },
  { id: 'drain', label: 'Drain' },
];

const NOUNS: Readonly<Record<SlotKind, string>> = {
  mod: 'mods',
  exilus: 'exilus mods',
  arcane: 'arcanes',
};

/** What a drag of the keys carries: each mod and its max rank. */
const itemsOf = (byId: ReadonlyMap<string, Module>) => (keys: Set<Key>) =>
  [...keys].flatMap((key) => {
    const mod = byId.get(String(key));
    if (mod === undefined) return [];
    const at = String(maxRankOf(mod));
    return [{ [MOD_TYPE]: mod.id, [RANK_TYPE]: at, 'text/plain': mod.name }];
  });

/**
 * Its list, which a vertical wheel scrolls sideways, and a toggle that opens or folds it. A native
 * listener, as React's wheel events are passive and can't keep the page from scrolling too.
 */
const useShown = ({ isOpen, onOpenChange }: ModPickerProps) => {
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const list = listRef.current;
    if (list === null) return undefined;
    const handleWheel = (event: WheelEvent) => {
      const left = wheeledLeft(list, event);
      if (left === undefined) return;
      event.preventDefault();
      list.scrollLeft = left;
    };
    list.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      list.removeEventListener('wheel', handleWheel);
    };
  }, [isOpen]);
  return { isOpen, listRef, handleToggle: () => onOpenChange(!isOpen) };
};

/** The search, polarity and order, the modules they leave, and a pick by action or by drag, each at its max rank. */
export const useModPicker = (props: ModPickerProps) => {
  const { weapon, kind, onPick } = props;
  const [search, setSearch] = useState('');
  const [polarity, setPolarity] = useState<Polarity>();
  const [order, setOrder] = useState<PickOrder>('name');
  const pickable = pickableOf({ ...props, search, polarity, order });
  const byId = new Map(pickable.map(({ mod }) => [mod.id, mod]));
  const handleAction = (key: Key) => {
    const mod = byId.get(String(key));
    if (mod !== undefined) onPick(mod.id, maxRankOf(mod));
  };
  const { dragAndDropHooks } = useDragAndDrop({ getItems: itemsOf(byId) });
  const noun = NOUNS[kind];
  return {
    ...useShown(props),
    toggleLabel: `Hide ${noun}`,
    showLabel: `Show ${noun}`,
    search,
    pickable,
    dragAndDropHooks,
    searchLabel: `Search ${noun}`,
    listLabel: `${noun[0]?.toUpperCase() ?? ''}${noun.slice(1)} for ${weapon.name}`,
    emptyText: `No ${noun} for ${weapon.name} match "${search}".`,
    polarity: polarity ?? ANY,
    polarityOptions: POLARITY_OPTIONS,
    order,
    orderOptions: ORDER_OPTIONS,
    handleSearch: setSearch,
    handlePolarity: (id: string) => {
      setPolarity(id === ANY ? undefined : polaritySchema.parse(id));
    },
    handleOrder: (id: string) => {
      setOrder(id === 'drain' ? 'drain' : 'name');
    },
    handleAction,
  };
};
