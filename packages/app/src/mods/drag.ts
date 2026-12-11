import { type DragTypes, type DropItem, isTextDropItem } from 'react-aria-components';

import type { Equipped, SlotId } from './slots';

/** What a dragged mod carries: its id, under a type no other drag has. */
export const MOD_TYPE = 'application/x-abacus-mod';

/** The rank it goes in at, where the picker chose one. */
export const RANK_TYPE = 'application/x-abacus-rank';

/** The slot it was dragged from, where it came from the grid. */
export const SLOT_TYPE = 'application/x-abacus-slot';

export type DroppedMod = {
  readonly id: string;
  readonly rank: number | undefined;
  readonly from?: string;
};

/** A drop target takes a mod and nothing else. */
export const modDropOperation = (types: DragTypes) => (types.has(MOD_TYPE) ? 'copy' : 'cancel');

/** The first mod among what was dropped, and its rank if it carries one. */
export const droppedMod = async (items: readonly DropItem[]): Promise<DroppedMod | undefined> => {
  const item = items.find((dropped) => isTextDropItem(dropped) && dropped.types.has(MOD_TYPE));
  if (item === undefined || !isTextDropItem(item)) return undefined;
  const rank = item.types.has(RANK_TYPE) ? Number(await item.getText(RANK_TYPE)) : undefined;
  const id = await item.getText(MOD_TYPE);
  return item.types.has(SLOT_TYPE)
    ? { id, rank, from: await item.getText(SLOT_TYPE) }
    : { id, rank };
};

/** What a drag of a slot's mod carries: the mod, its rank and the slot. */
export const slotDragItems = (id: SlotId, equipped: Equipped | undefined) =>
  equipped === undefined
    ? []
    : [
        {
          [MOD_TYPE]: equipped.mod.id,
          [RANK_TYPE]: String(equipped.rank),
          [SLOT_TYPE]: String(id),
          'text/plain': equipped.mod.name,
        },
      ];
