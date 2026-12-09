import { type DragTypes, type DropItem, isTextDropItem } from 'react-aria-components';

/** What a dragged mod carries: its id, under a type no other drag has. */
export const MOD_TYPE = 'application/x-abacus-mod';

/** The rank it goes in at, where the picker chose one. */
export const RANK_TYPE = 'application/x-abacus-rank';

export type DroppedMod = { readonly id: string; readonly rank: number | undefined };

/** A drop target takes a mod and nothing else. */
export const modDropOperation = (types: DragTypes) => (types.has(MOD_TYPE) ? 'copy' : 'cancel');

/** The first mod among what was dropped, and its rank if it carries one. */
export const droppedMod = async (items: readonly DropItem[]): Promise<DroppedMod | undefined> => {
  const item = items.find((dropped) => isTextDropItem(dropped) && dropped.types.has(MOD_TYPE));
  if (item === undefined || !isTextDropItem(item)) return undefined;
  const rank = item.types.has(RANK_TYPE) ? Number(await item.getText(RANK_TYPE)) : undefined;
  return { id: await item.getText(MOD_TYPE), rank };
};
