import { type DragTypes, type DropItem, isTextDropItem } from 'react-aria-components';

/** What a dragged mod carries: its id, under a type no other drag has. */
export const MOD_TYPE = 'application/x-abacus-mod';

/** A drop target takes a mod and nothing else. */
export const modDropOperation = (types: DragTypes) => (types.has(MOD_TYPE) ? 'copy' : 'cancel');

/** The id of the first mod among what was dropped. */
export const droppedModId = async (items: readonly DropItem[]) => {
  const item = items.find((dropped) => isTextDropItem(dropped) && dropped.types.has(MOD_TYPE));
  return item !== undefined && isTextDropItem(item) ? item.getText(MOD_TYPE) : undefined;
};
