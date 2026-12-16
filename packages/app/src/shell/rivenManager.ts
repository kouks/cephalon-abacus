import type { Library } from '@abacus/data/load/library';
import { userFilesOf } from '@abacus/data/load/userItems';
import type { Module } from '@abacus/data/schema/module';
import { USER_PREFIX } from '@abacus/data/schema/primitives';

import type { Engine } from '@/engine/connectEngine';
import { type Layout, modulesOf } from '@/mods/layout';
import type { RivenManagerProps } from '@/mods/RivenManager/RivenManager';
import { errorsOf, importUserFiles, keepUserFiles } from '@/user/keepUserFiles';
import { exportOf, withoutItem } from '@/user/userFiles';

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

/**
 * What the riven manager shows and does (ABA-493): every riven of the user's, each change to them
 * loaded by the engine and kept in the browser, and a riven deleted taken off the builds first, so
 * the library without it finds none on them to say is gone.
 */
export const rivenManagerOf = (
  library: Library,
  engine: Pick<Engine, 'userFiles'>,
  { state, setState }: Kept,
): Omit<RivenManagerProps, 'isOpen' | 'onOpenChange'> => {
  const kept = userFilesOf(library);
  return {
    rivens: [...library.modules.values()].filter(isUsersRiven),
    buildsWith: (id) => buildsWith(state, id),
    onDelete: async (id) => {
      setState(withoutModule(state, id));
      return errorsOf(await keepUserFiles(engine, withoutItem(kept, id)));
    },
    onImport: async (text) => errorsOf(await importUserFiles(engine, library, text)),
    exported: () => exportOf(kept),
  };
};
