import type { Library } from '@abacus/data/load/library';
import type { LibraryFile } from '@abacus/data/load/readItems';
import { userFilesOf } from '@abacus/data/load/userItems';
import { MAX_RANK } from '@abacus/data/riven/rivenOf';
import type { Module } from '@abacus/data/schema/module';
import { USER_PREFIX } from '@abacus/data/schema/primitives';
import type { Weapon } from '@abacus/data/schema/weapon';

import type { Engine } from '@/engine/connectEngine';
import type { UserReply } from '@/engine/protocol';
import { fits } from '@/mods/fits';
import type { RivenDialogProps } from '@/mods/RivenDialog/RivenDialog';
import { readText } from '@/ocr/readText';
import { importUserFiles, keepUserFiles } from '@/user/keepUserFiles';
import { exportOf, withModule, withoutItem } from '@/user/userFiles';

const NO_SLOT = 'No slot is free: empty one, then equip it from Your rivens';

const errorsOf = (reply: UserReply) => (reply.status === 'loaded' ? [] : reply.errors);

type Options = {
  readonly library: Library;
  readonly engine: Pick<Engine, 'userFiles'>;
  readonly weapon: Weapon;
  /** Puts a module in a free slot: false where none is free. */
  readonly putOn: (mod: Module, rank: number) => boolean;
  /** Takes a module out of the slots that have it. */
  readonly unequip: (modId: string) => void;
};

const isUsersRiven = (weapon: Weapon) => (mod: Module) =>
  mod.kind === 'riven' && mod.id.startsWith(USER_PREFIX) && fits(mod, weapon);

/**
 * What the riven dialog shows and does (ABA-352): the user's rivens for the weapon, each change to
 * them loaded by the engine and kept in the browser, and a riven saved or picked put on.
 */
export const rivenDialogOf = (
  options: Options,
): Omit<RivenDialogProps, 'isOpen' | 'onOpenChange'> => {
  const { library, engine, weapon, putOn, unequip } = options;
  const kept = userFilesOf(library);
  const keep = async (files: readonly LibraryFile[]) =>
    errorsOf(await keepUserFiles(engine, files));
  return {
    weapon,
    traits: library.rivens,
    rivens: [...library.modules.values()].filter(isUsersRiven(weapon)),
    onSave: async (riven, rank) => {
      const errors = await keep(withModule(kept, riven));
      if (errors.length > 0) return errors;
      return putOn(riven, rank) ? [] : [`${riven.name} is kept. ${NO_SLOT}`];
    },
    onEquip: (modId) => {
      const riven = library.modules.get(modId);
      return riven !== undefined && putOn(riven, MAX_RANK) ? [] : [NO_SLOT];
    },
    onDelete: (modId) => {
      unequip(modId);
      return keep(withoutItem(kept, modId));
    },
    onImport: async (text) => errorsOf(await importUserFiles(engine, library, text)),
    exported: () => exportOf(kept),
    readText,
  };
};
