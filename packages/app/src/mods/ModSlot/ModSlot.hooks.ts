import { type MouseEvent, useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { ButtonProps, DropItem } from 'react-aria-components';
import { useDrag } from 'react-aria-components/useDrag';
import { useDrop } from 'react-aria-components/useDrop';

import { droppedMod, modDropOperation, slotDragItems } from '../drag';
import { drainIn, fitOf } from '../drain';
import type { SlotKind } from '../problems';
import type { ModSlotProps } from './ModSlot';
import * as styles from './ModSlot.css';

/** Alt and an arrow: how many slots it moves a mod, in a grid of 4 columns. */
const NUDGES: Readonly<Record<string, number>> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -4,
  ArrowDown: 4,
};

type KeyboardEvent = Parameters<NonNullable<ButtonProps['onKeyDown']>>[0];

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

const STEPS: Readonly<Record<string, number>> = { '+': 1, '=': 1, '-': -1 };

/** + or − its mod's rank, within 0 and its max; false where the key isn't one. */
const stepRank = ({ equipped, onRankChange }: ModSlotProps, key: string) => {
  const step = STEPS[key];
  if (equipped === undefined || step === undefined || onRankChange === undefined) return false;
  const next = equipped.rank + step;
  if (next >= 0 && next <= (equipped.mod.rank?.max ?? 0)) onRankChange(next);
  return true;
};

/** Its keys: Delete removes its mod, Alt and an arrow moves it, + and − change its rank. */
const keysOf = (props: ModSlotProps) => (event: KeyboardEvent) => {
  const { equipped, onRemove, onNudge } = props;
  if (equipped === undefined) return;
  const by = event.altKey ? NUDGES[event.key] : undefined;
  if (by !== undefined && onNudge !== undefined) onNudge(by);
  else if (event.key === 'Delete' || event.key === 'Backspace') onRemove();
  else if (!stepRank(props, event.key)) event.continuePropagation();
};

const classOf = ({ equipped, problem }: ModSlotProps) => {
  if (equipped === undefined) return problem === undefined ? styles.button : styles.problemButton;
  return problem === undefined ? styles.cover : styles.problemCover;
};

const buttonOf = (props: ModSlotProps, problemId: string) => ({
  className: classOf(props),
  'aria-label': nameOf(props),
  ...(props.problem === undefined ? {} : { 'aria-describedby': problemId }),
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
      onContextMenu: removeOnContextMenu(props),
      'data-drop-target': isDropTarget || undefined,
      'data-dragging': isDragged || undefined,
    },
    isDragged,
    button: buttonOf(props, problemId),
    card: cardOf(props),
  };
};
