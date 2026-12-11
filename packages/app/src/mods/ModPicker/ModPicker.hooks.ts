import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { type Key, useDragAndDrop } from 'react-aria-components';

import { MOD_TYPE, RANK_TYPE } from '../drag';
import type { Module, Polarity } from '@abacus/data/schema/module';
import { polaritySchema } from '@abacus/data/schema/module';

import { maxRankOf, type ModFilter, pickableOf, type PickOrder } from '../pickable';
import { polarityOption } from '../polarityOptions';
import { wheeledLeft } from '../wheel';
import type { ModPickerProps } from './ModPicker';

const ANY = 'any';

/** Every polarity a mod can have: a universal one is a slot's alone. */
const POLARITY_OPTIONS = [
  { id: ANY, label: 'Any polarity' },
  ...polaritySchema.options.filter((polarity) => polarity !== 'universal').map(polarityOption),
];

const FILTER_OPTIONS: readonly { id: ModFilter; label: string }[] = [
  { id: 'damage', label: 'Damage' },
  { id: 'exilus', label: 'Exilus' },
];

const ORDER_OPTIONS = [
  { id: 'name', label: 'Name' },
  { id: 'drain', label: 'Drain' },
];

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
  const toggle = {
    icon: isOpen ? 'chevronDown' : 'chevronRight',
    label: isOpen ? 'Hide mods' : 'Show mods',
    isExpanded: isOpen,
    onPress: () => onOpenChange(!isOpen),
  } as const;
  return { isOpen, listRef, toggle };
};

/** Damage or exilus mods, which pressing the chosen one again clears. */
const filterOf = ({ filter, onFilterChange }: ModPickerProps) => ({
  filter,
  filterOptions: FILTER_OPTIONS,
  handleFilter: (id: string) => {
    onFilterChange(id === 'exilus' ? 'exilus' : 'damage');
  },
  handleFilterClear: () => {
    onFilterChange(undefined);
  },
});

/** A drag of a mod, and which mod it is, folded at once so the browser's picture of it is too. */
const useDragged = (byId: ReadonlyMap<string, Module>) => {
  const [dragged, setDragged] = useState<Key>();
  const { dragAndDropHooks } = useDragAndDrop({
    getItems: itemsOf(byId),
    onDragStart: ({ keys }) => {
      flushSync(() => {
        setDragged([...keys][0]);
      });
    },
    onDragEnd: () => {
      setDragged(undefined);
    },
  });
  return { dragAndDropHooks, dragged };
};

/**
 * The search, polarity, filter and order, the modules they leave, and a pick by action or by drag,
 * each at its max rank. The filter is its section's, as a slot's press sets it.
 */
export const useModPicker = (props: ModPickerProps) => {
  const { weapon, filter, onPick } = props;
  const [search, setSearch] = useState('');
  const [polarity, setPolarity] = useState<Polarity>();
  const [order, setOrder] = useState<PickOrder>('drain');
  // Exilus mods with the rest, so a cleared filter finds both: the arcane has a dialog of its own.
  const pickable = pickableOf({ ...props, kind: 'mod', search, polarity, filter, order });
  const byId = new Map(pickable.map(({ mod }) => [mod.id, mod]));
  const handleAction = (key: Key) => {
    const mod = byId.get(String(key));
    if (mod !== undefined) onPick(mod.id, maxRankOf(mod));
  };
  return {
    ...useShown(props),
    ...useDragged(byId),
    search,
    pickable,
    searchLabel: 'Search mods',
    listLabel: `Mods for ${weapon.name}`,
    emptyText: `No mods for ${weapon.name} match.`,
    polarity: polarity ?? ANY,
    polarityOptions: POLARITY_OPTIONS,
    ...filterOf(props),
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
