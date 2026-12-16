import type { Library } from '@abacus/data/load/library';
import type { LibraryFile } from '@abacus/data/load/readItems';
import { userFilesOf } from '@abacus/data/load/userItems';
import type { Module } from '@abacus/data/schema/module';
import { USER_PREFIX } from '@abacus/data/schema/primitives';

import type { Engine } from '@/engine/connectEngine';
import { weaponOfRiven } from '@/mods/keptRivens';
import { type Layout, modulesOf } from '@/mods/layout';
import type { RivenManagerProps } from '@/mods/RivenManager/RivenManager';
import { readText } from '@/ocr/readText';
import { errorsOf, importUserFiles, keepUserFiles } from '@/user/keepUserFiles';
import { exportOf, withModule, withoutItem } from '@/user/userFiles';

import { type Build, type Builds, withSlots } from './builds';
import { tabLabel } from './buildTabs';

/** The builds the page keeps, and what keeps them changed. */
type Kept = { readonly state: Builds; readonly setState: (state: Builds) => void };

const isUsersRiven = (mod: Module) => mod.kind === 'riven' && mod.id.startsWith(USER_PREFIX);

const isOn = (build: Build, id: string) =>
  modulesOf(build.slots).some(({ moduleId }) => moduleId === id);

const slotsWithout = (slots: Layout, id: string): Layout =>
  Object.fromEntries(Object.entries(slots).filter(([, instance]) => instance?.moduleId !== id));

/** The builds a module is in a slot of, as their tabs name them: "A · Felarx". */
export const buildsWith = (state: Builds, id: string): readonly string[] =>
  state.builds.flatMap((build, index) => (isOn(build, id) ? [tabLabel(build, index)] : []));

/** The builds without a module in any of their slots: a riven deleted (ABA-493). */
export const withoutModule = (state: Builds, id: string): Builds => ({
  ...state,
  builds: state.builds.map((build) =>
    isOn(build, id) ? withSlots(build, slotsWithout(build.slots, id)) : build,
  ),
});

/** A module's slots on another's: where a build has both, the one it had stays, and alone. */
const slotsMoved = (slots: Layout, from: string, to: string): Layout => {
  const hasIt = Object.values(slots).some((instance) => instance?.moduleId === to);
  return Object.fromEntries(
    Object.entries(slots).flatMap(([slot, instance]) => {
      if (instance?.moduleId !== from) return [[slot, instance]];
      return hasIt ? [] : [[slot, { ...instance, moduleId: to }]];
    }),
  );
};

/** The builds with another module in each slot one was in, at its rank: a riven edited (ABA-510). */
export const withModuleMoved = (state: Builds, from: string, to: string): Builds => ({
  ...state,
  builds: state.builds.map((build) =>
    isOn(build, from) ? withSlots(build, slotsMoved(build.slots, from, to)) : build,
  ),
});

/**
 * What the riven manager shows and does (ABA-493): every riven of the user's, each change to them
 * loaded by the engine and kept in the browser, and a riven deleted taken off the builds first, so
 * the library without it finds none on them to say is gone. A riven edited is loaded, then put on
 * the builds in the old one's place, which then goes (ABA-510): one unchanged, its id the same,
 * changes nothing, and one made like another kept becomes it.
 */
export const rivenManagerOf = (
  library: Library,
  engine: Pick<Engine, 'userFiles'>,
  { state, setState }: Kept,
): Omit<RivenManagerProps, 'isOpen' | 'onOpenChange'> => {
  const kept = userFilesOf(library);
  const keep = async (files: readonly LibraryFile[]) =>
    errorsOf(await keepUserFiles(engine, files));
  return {
    rivens: [...library.modules.values()].filter(isUsersRiven),
    buildsWith: (id) => buildsWith(state, id),
    onDelete: async (id) => {
      setState(withoutModule(state, id));
      return keep(withoutItem(kept, id));
    },
    traits: library.rivens,
    readText,
    weaponOf: (riven) => weaponOfRiven(library.weapons.values(), riven),
    onEdit: async (old, riven) => {
      if (riven.id === old.id) return [];
      const files = withModule(kept, riven);
      const errors = await keep(files);
      if (errors.length > 0) return errors;
      setState(withModuleMoved(state, old.id, riven.id));
      return keep(withoutItem(files, old.id));
    },
    onImport: async (text) => errorsOf(await importUserFiles(engine, library, text)),
    exported: () => exportOf(kept),
  };
};
