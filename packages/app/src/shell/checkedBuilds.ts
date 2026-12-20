import type { Library } from '@abacus/data/load/library';
import type { ModuleInstance } from '@abacus/data/schema/scenario';

import type { Layout } from '@/mods/layout';

import { type Build, type Builds, DEFAULT_BUILDS, withSlots } from './builds';
import { archivedOf } from './archive';
import { comparisonsOf, isComparison } from './comparisons';
import { withOwnSwitches } from './ownSwitches';
import { type Target, targetOf, withTarget } from './targets';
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

const kindsIn = (group: Target['group']) => {
  if (group === undefined) return [];
  return ('placed' in group ? group.placed : group.roster).map(({ id }) => id);
};

/**
 * A target, and the ids of the enemies the library lacks: its enemy the default one where it is one
 * of them, and its battle group gone where any of its kinds is (ABA-593).
 */
const checkedTarget = (
  target: Target,
  library: Library,
): { readonly target: Target; readonly gone: readonly string[] } => {
  const { enemy, aim, distance, group } = target;
  const gone = [enemy.id, ...kindsIn(group)].filter((id) => !library.enemies.has(id));
  if (gone.length === 0) return { target, gone: NOTHING };
  const known = gone.includes(enemy.id) ? DEFAULT_BUILDS.shared.enemy : enemy;
  return { target: { enemy: known, aim, distance }, gone };
};

/** A tab with its own target checked (ABA-585): itself where it lacks nothing. */
const checkedTab = <T extends { readonly target?: Target }>(tab: T, library: Library) => {
  if (tab.target === undefined) return { tab, gone: NOTHING };
  const { target, gone } = checkedTarget(tab.target, library);
  return { tab: gone.length === 0 ? tab : { ...tab, target }, gone };
};

/** A build without the modules or enemy the library lacks, and their ids; itself where it lacks none. */
const checkedBuild = (kept: Build, library: Library) => {
  const { tab: build, gone: enemy } = checkedTab(kept, library);
  const slots = knownIn(build.slots, library);
  const warframe = knownIn(build.warframe ?? {}, library);
  const pieces = knownOf(build.pieces, library);
  const buffs = knownOf(build.buffs, library);
  const gone = [...enemy, ...slots.gone, ...warframe.gone, ...pieces.gone, ...buffs.gone];
  if (gone.length === 0) return { build, gone };
  const fewer = { ...build, warframe: warframe.layout, pieces: pieces.kept, buffs: buffs.kept };
  return { build: withSlots(fewer, slots.layout), gone };
};

/**
 * The builds on a weapon the library has, each without the modules it lacks and the switches set on
 * what isn't in it, and what went.
 */
const checkedBuilds = (state: Builds, library: Library) => {
  const onWeapons = state.builds.filter(({ build }) => library.weapons.has(build.weaponId));
  const weaponsGone = state.builds
    .filter((build) => !onWeapons.includes(build))
    .map(({ build }) => build.weaponId);
  const checked = onWeapons.map((build) => checkedBuild(build, library));
  return {
    builds: checked.map(({ build }) => withOwnSwitches(build)),
    gone: [...weaponsGone, ...checked.flatMap(({ gone }) => gone)],
  };
};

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
 * weapon it lacks, a module, and an enemy, for which the default one stands in, in any tab; and
 * without the switches of what came off a build. Without a library yet, or where nothing goes, the
 * same builds, so the scenario made of them stays the same.
 */
export const checkedIn = (state: Builds, library: Library | undefined): Checked => {
  if (library === undefined) return { state, dropped: NOTHING };
  const { builds, gone } = checkedBuilds(state, library);
  const comparisons = comparisonsOf(state).map((each) => checkedTab(each, library));
  const { target, gone: enemyGone } = checkedTarget(targetOf(state.shared), library);
  const dropped = [
    ...new Set([...gone, ...comparisons.flatMap((each) => each.gone), ...enemyGone]),
  ];
  if (dropped.length === 0) {
    const isSame = builds.every((build, at) => build === state.builds[at]);
    return { state: isSame ? state : { ...state, builds }, dropped: NOTHING };
  }
  const kept = builds.length > 0 ? builds : DEFAULT_BUILDS.builds;
  const archived = archivedIn(state, kept);
  const shelf = state.archived === undefined ? {} : { archived };
  return {
    state: {
      ...state,
      builds: kept,
      ...shelf,
      selected: selectedIn(state, kept, archived),
      shared: withTarget(state.shared, target),
      ...(state.comparisons !== undefined && { comparisons: comparisons.map(({ tab }) => tab) }),
    },
    dropped,
  };
};
