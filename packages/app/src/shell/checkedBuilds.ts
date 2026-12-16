import type { Library } from '@abacus/data/load/library';
import type { ModuleInstance } from '@abacus/data/schema/scenario';

import type { Layout } from '@/mods/layout';

import { type Build, type Builds, DEFAULT_BUILDS, withSlots } from './builds';
import { archivedOf } from './archive';
import { isComparison } from './comparisons';
import type { WarframeLayout } from './warframe';

/** The builds as they were, or without what the library lacks, and what that was, by id. */
export type Checked = { readonly state: Builds; readonly dropped: readonly string[] };

const NOTHING: readonly string[] = [];

const isKnownIn =
  (library: Library) =>
  ({ moduleId }: ModuleInstance) =>
    library.modules.has(moduleId);

/** A layout's slots without a module the library lacks, and the ids of those it lacked. */
const knownIn = (layout: Layout | WarframeLayout, library: Library) => {
  const entries = Object.entries(layout).filter(
    (entry): entry is [string, ModuleInstance] => entry[1] !== undefined,
  );
  const isKnown = isKnownIn(library);
  return {
    layout: Object.fromEntries(entries.filter(([, instance]) => isKnown(instance))),
    gone: entries.filter(([, instance]) => !isKnown(instance)).map(([, { moduleId }]) => moduleId),
  };
};

/** A list's modules that the library has, and the ids of those it lacks. */
const knownOf = (list: readonly ModuleInstance[] = [], library: Library) => {
  const isKnown = isKnownIn(library);
  return {
    kept: list.filter(isKnown),
    gone: list.filter((each) => !isKnown(each)).map(({ moduleId }) => moduleId),
  };
};

/** A build without the modules the library lacks, and their ids; itself where it lacks none. */
const checkedBuild = (build: Build, library: Library) => {
  const slots = knownIn(build.slots, library);
  const warframe = knownIn(build.warframe ?? {}, library);
  const pieces = knownOf(build.pieces, library);
  const buffs = knownOf(build.buffs, library);
  const gone = [...slots.gone, ...warframe.gone, ...pieces.gone, ...buffs.gone];
  if (gone.length === 0) return { build, gone };
  const fewer = { ...build, warframe: warframe.layout, pieces: pieces.kept, buffs: buffs.kept };
  return { build: withSlots(fewer, slots.layout), gone };
};

/** The builds on a weapon the library has, each without the modules it lacks, and what went. */
const checkedBuilds = (state: Builds, library: Library) => {
  const onWeapons = state.builds.filter(({ build }) => library.weapons.has(build.weaponId));
  const weaponsGone = state.builds
    .filter((build) => !onWeapons.includes(build))
    .map(({ build }) => build.weaponId);
  const checked = onWeapons.map((build) => checkedBuild(build, library));
  return {
    builds: checked.map(({ build }) => build),
    gone: [...weaponsGone, ...checked.flatMap(({ gone }) => gone)],
  };
};

/** The enemy, or the default one where the library lacks it, and its id where it does. */
const checkedEnemy = ({ enemy }: Builds['shared'], library: Library) =>
  library.enemies.has(enemy.id)
    ? { enemy, gone: NOTHING }
    : { enemy: DEFAULT_BUILDS.shared.enemy, gone: [enemy.id] };

/** The archive, without the first build where every build left is in it: one must show (ABA-501). */
const archivedIn = (state: Builds, builds: readonly Build[]) => {
  const archived = archivedOf(state);
  return builds.every(({ id }) => archived.includes(id))
    ? archived.filter((id) => id !== builds[0]?.id)
    : archived;
};

/** The build or comparison on screen, or the first build shown where it went: never one archived. */
const selectedIn = (state: Builds, builds: readonly Build[], archived: readonly string[]) => {
  const isShown = (id: string) => !archived.includes(id);
  const isThere =
    isComparison(state, state.selected) || builds.some(({ id }) => id === state.selected);
  if (isThere && isShown(state.selected)) return state.selected;
  return builds.find(({ id }) => isShown(id))?.id ?? DEFAULT_BUILDS.selected;
};

/**
 * The builds the browser kept, or a link carried, without what this library lacks: a build on a
 * weapon it lacks, a module, and an enemy, for which the default one stands in. Without a library
 * yet, or where it lacks nothing, the same builds, so the scenario made of them stays the same.
 */
export const checkedIn = (state: Builds, library: Library | undefined): Checked => {
  if (library === undefined) return { state, dropped: NOTHING };
  const { builds, gone } = checkedBuilds(state, library);
  const { enemy, gone: enemyGone } = checkedEnemy(state.shared, library);
  const dropped = [...gone, ...enemyGone];
  if (dropped.length === 0) return { state, dropped: NOTHING };
  const kept = builds.length > 0 ? builds : DEFAULT_BUILDS.builds;
  const archived = archivedIn(state, kept);
  const shelf = state.archived === undefined ? {} : { archived };
  const shared = { ...state.shared, enemy };
  return {
    state: {
      ...state,
      builds: kept,
      ...shelf,
      selected: selectedIn(state, kept, archived),
      shared,
    },
    dropped,
  };
};
