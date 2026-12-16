import type { Library } from '@abacus/data/load/library';
import type { LibraryFile } from '@abacus/data/load/readItems';
import { userFilesOf } from '@abacus/data/load/userItems';
import { MAX_RANK } from '@abacus/data/riven/rivenOf';
import type { Module } from '@abacus/data/schema/module';
import type { Weapon } from '@abacus/data/schema/weapon';

import type { Engine } from '@/engine/connectEngine';
import type { RivenDialogProps } from '@/mods/RivenDialog/RivenDialog';
import { readText } from '@/ocr/readText';
import { errorsOf, keepUserFiles } from '@/user/keepUserFiles';
import { withModule } from '@/user/userFiles';

const NO_SLOT = 'Saved, but no slot is free to equip it';

type Options = {
  readonly library: Library;
  readonly engine: Pick<Engine, 'userFiles'>;
  readonly weapon: Weapon;
  /** Puts a module in a free slot: false where none is free. */
  readonly putOn: (mod: Module, rank: number) => boolean;
  /** The riven manager's, which All rivens opens. */
  readonly rivens: { readonly onOpenChange: (isOpen: boolean) => void };
};

/**
 * What the riven dialog does (ABA-352): a riven saved loaded by the engine, kept in the browser and
 * put on, and All rivens opening the riven manager (ABA-494).
 */
export const rivenDialogOf = (
  options: Options,
): Omit<RivenDialogProps, 'isOpen' | 'onOpenChange'> => {
  const { library, engine, weapon, putOn, rivens } = options;
  const kept = userFilesOf(library);
  const keep = async (files: readonly LibraryFile[]) =>
    errorsOf(await keepUserFiles(engine, files));
  return {
    weapon,
    traits: library.rivens,
    onSave: async (riven) => {
      const errors = await keep(withModule(kept, riven));
      if (errors.length > 0) return errors;
      return putOn(riven, MAX_RANK) ? [] : [NO_SLOT];
    },
    onAllRivens: () => {
      rivens.onOpenChange(true);
    },
    readText,
  };
};
