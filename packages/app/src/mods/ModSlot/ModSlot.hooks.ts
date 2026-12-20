import { type MouseEvent, useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { DropItem } from 'react-aria-components';
import { useDrag } from 'react-aria-components/useDrag';
import { useDrop } from 'react-aria-components/useDrop';

import { droppedMod, modDropOperation, slotDragItems } from '../drag';
import { drainIn, fitOf } from '../drain';
import { keysOf } from '../slotKeys';
import type { SlotKind } from '../problems';
import type { ModSlotProps } from './ModSlot';
import * as styles from './ModSlot.css';

/** What an empty slot says, which its name starts with, as it must hold the text it shows. */
const EMPTY: Readonly<Record<SlotKind, string>> = {
  mod: 'Add mod',
  exilus: 'Add exilus mod',
  arcane: 'Add arcane',
};

const nameOf = ({ label, kind, equipped }: ModSlotProps) =>
  equipped === undefined
    ? `${EMPTY[kind]}, ${label}, empty`
    : `${label}: ${equipped.mod.name}, rank ${String(equipped.rank)}`;

const classOf = ({ equipped, problem }: ModSlotProps) => {
  if (equipped === undefined) return problem === undefined ? styles.button : styles.problemButton;
  return problem === undefined ? styles.cover : styles.problemCover;
};

/** Its problem and whether it is next, by the hidden spans that say them. */
const describedBy = ({ problem, isNext }: ModSlotProps, problemId: string) =>
  [...(problem === undefined ? [] : [problemId]), ...(isNext ? [`${problemId}-next`] : [])].join(
    ' ',
  );

const buttonOf = (props: ModSlotProps, problemId: string) => ({
  className: classOf(props),
  'aria-label': nameOf(props),
  ...(describedBy(props, problemId) === ''
    ? {}
    : { 'aria-describedby': describedBy(props, problemId) }),
  ...(props.equipped !== undefined && {
    'aria-keyshortcuts': 'Delete Alt+ArrowLeft Alt+ArrowRight + -',
  }),
  onPress: props.onPress,
  onKeyDown: keysOf(props),
});

/** A right-click removes its mod, in place of the browser's menu. */
const removeOnContextMenu =
  ({ equipped, onRemove }: ModSlotProps) =>
  (event: MouseEvent) => {
    if (equipped === undefined) return;
    event.preventDefault();
    onRemove();
  };

/** What its card shows of its slot: the drain in it, and how its polarity met the mod's. */
const cardOf = ({ equipped, polarity }: ModSlotProps) =>
  equipped === undefined
    ? {}
    : {
        drain: drainIn(equipped.mod, equipped.rank, polarity),
        fit: fitOf(equipped.mod, polarity),
      };

/** A drag of its mod, which one dropped nowhere removes. */
const useSlotDrag = (props: ModSlotProps) => {
  const [isDragged, setDragged] = useState(false);
  // Never disabled: a slot a drag empties would miss the drag's end, and stay faded once refilled.
  const { dragProps } = useDrag({
    hasDragButton: true,
    getItems: () => slotDragItems(props.id, props.equipped),
    // At once, so the browser's picture of the drag is the folded card.
    onDragStart: () => {
      flushSync(() => {
        setDragged(true);
      });
    },
    onDragEnd: ({ dropOperation }) => {
      setDragged(false);
      if (dropOperation === 'cancel') props.onRemove();
    },
  });
  return { dragProps: { ...dragProps, draggable: props.equipped !== undefined }, isDragged };
};

/**
 * A drop target for a mod, and, filled, a drag source of its mod and slot. A drag dropped nowhere
 * removes it. The drag has no button of its own, so Enter still picks, and Tab stops once.
 */
export const useModSlot = (props: ModSlotProps) => {
  const { onDrop } = props;
  const problemId = useId();
  const ref = useRef<HTMLDivElement>(null);
  const { dropProps, isDropTarget } = useDrop({
    ref,
    hasDropButton: false,
    getDropOperation: modDropOperation,
    onDrop: ({ items }: { readonly items: readonly DropItem[] }) => {
      void droppedMod(items).then((mod) => {
        if (mod !== undefined) onDrop(mod);
      });
    },
  });
  const { dragProps, isDragged } = useSlotDrag(props);
  return {
    ref,
    problemId,
    emptyText: EMPTY[props.kind],
    zone: {
      // The one takes drops, the other starts drags: their handlers don't overlap.
      ...dropProps,
      ...dragProps,
      className: styles.zone,
      'data-next': props.isNext,
      'data-tutorial': props.kind === 'arcane' ? 'arcane' : undefined,
      onContextMenu: removeOnContextMenu(props),
      'data-drop-target': isDropTarget || undefined,
      'data-dragging': isDragged || undefined,
    },
    isDragged,
    button: buttonOf(props, problemId),
    card: cardOf(props),
  };
};
