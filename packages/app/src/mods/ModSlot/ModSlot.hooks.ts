import { useId, useRef } from 'react';
import type { DropItem } from 'react-aria-components';
import { useDrop } from 'react-aria-components/useDrop';

import { droppedMod, modDropOperation } from '../drag';
import { drainIn, fitOf } from '../drain';
import type { ModSlotProps } from './ModSlot';

/**
 * Its name says what is in it; a dropped mod's id goes to `onDrop`. The drop target is the slot
 * itself, without the extra button a DropZone adds, so a slot is one stop for Tab.
 */
export const useModSlot = ({ label, polarity, equipped, problem, onDrop }: ModSlotProps) => {
  const problemId = useId();
  const handleDrop = ({ items }: { readonly items: readonly DropItem[] }) => {
    void droppedMod(items).then((mod) => {
      if (mod !== undefined) onDrop(mod.id, mod.rank);
    });
  };
  const ref = useRef<HTMLDivElement>(null);
  const { dropProps, isDropTarget } = useDrop({
    ref,
    hasDropButton: false,
    getDropOperation: modDropOperation,
    onDrop: handleDrop,
  });
  const card =
    equipped === undefined
      ? {}
      : {
          drain: drainIn(equipped.mod, equipped.rank, polarity),
          fit: fitOf(equipped.mod, polarity),
        };
  return {
    name:
      equipped === undefined
        ? `${label}, empty`
        : `${label}: ${equipped.mod.name}, rank ${String(equipped.rank)}`,
    problemId,
    describedBy: problem === undefined ? {} : { 'aria-describedby': problemId },
    card,
    ref,
    dropProps,
    isDropTarget,
  };
};
