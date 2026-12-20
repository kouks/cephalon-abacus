import { useRef, useState } from 'react';
import { type DragTypes, type DropItem, isTextDropItem } from 'react-aria-components';
import { useDrag } from 'react-aria-components/useDrag';
import { useDrop } from 'react-aria-components/useDrop';

import type { MenuProps } from '@/ui/Menu/Menu';

import type { NavTabProps } from './NavTab';

/** What a dragged tab carries, by kind: its id, under a type no other drag has. */
const TYPES = {
  build: 'application/x-abacus-build-tab',
  comparison: 'application/x-abacus-comparison-tab',
};

/** The id of the tab of this kind among what was dropped, if one was. */
const droppedId = async (items: readonly DropItem[], type: string) => {
  const item = items.find((dropped) => isTextDropItem(dropped) && dropped.types.has(type));
  return item !== undefined && isTextDropItem(item) ? item.getText(type) : undefined;
};

/** Its label's tooltip, which opens only on one cut short. */
const useTip = () => {
  const name = useRef<HTMLSpanElement>(null);
  const [isOpen, setOpen] = useState(false);
  const isCut = () => name.current !== null && name.current.scrollWidth > name.current.clientWidth;
  return {
    name,
    tip: { isOpen, onOpenChange: (next: boolean) => setOpen(next && isCut()) },
  };
};

/** Moved out of the row from its own menu, it can't take the focus back: the menu it went to does. */
const restoreFocus: NonNullable<MenuProps['restoreFocus']> = ({ defaultTarget }) =>
  defaultTarget
    ?.closest('[data-over]')
    ?.closest('nav')
    ?.querySelector<HTMLElement>('[data-more] button') ?? defaultTarget;

/** Its tab, a drag source of its id and a drop target of its kind's. */
export const useNavTab = (props: NavTabProps) => {
  const { id, kind, label, isOver, handleContextMenu, onMove } = props;
  const ref = useRef<HTMLLIElement>(null);
  const [isDragged, setDragged] = useState(false);
  const type = TYPES[kind];
  // No drag button: its menu moves it by keyboard, so Tab stops on the tab and its chevron alone.
  const { dragProps } = useDrag({
    hasDragButton: true,
    getItems: () => [{ [type]: id, 'text/plain': label }],
    onDragStart: () => setDragged(true),
    onDragEnd: () => setDragged(false),
  });
  const { dropProps, isDropTarget } = useDrop({
    ref,
    hasDropButton: false,
    getDropOperation: (types: DragTypes) => (types.has(type) ? 'move' : 'cancel'),
    onDrop: ({ items }: { readonly items: readonly DropItem[] }) => {
      void droppedId(items, type).then((dropped) => {
        if (dropped !== undefined && dropped !== id) onMove(dropped, id);
      });
    },
  });
  return {
    ...useTip(),
    restoreFocus,
    item: {
      ref,
      'data-tab': id,
      'data-over': isOver === true || undefined,
      // The one takes drops, the other starts drags: their handlers don't overlap.
      ...dropProps,
      ...dragProps,
      onContextMenu: handleContextMenu,
      'data-drop-target': (isDropTarget && !isDragged) || undefined,
      'data-dragging': isDragged || undefined,
    },
  };
};
